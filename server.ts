import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {
  adminStore,
  safeEqualStrings,
  signAdminToken,
  verifyAdminToken,
} from './server/adminStore.ts';
import type {AdminPermission, AdminSessionInfo} from './src/types/admin.ts';

interface AuthenticatedRequest extends Request {
  adminSession?: AdminSessionInfo;
}

const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 8080;
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({limit: '1mb'}));

app.get('/healthz', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'sobar-jan',
    env: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

function extractBearer(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({error: 'Admin authorization token required.'});
    return;
  }
  const verified = verifyAdminToken(token);
  if (!verified) {
    res.status(401).json({error: 'Invalid or expired admin session.'});
    return;
  }
  const session = adminStore.resolveLiveSession(verified);
  if (!session) {
    res.status(403).json({error: 'Admin account disabled or revoked.'});
    return;
  }
  req.adminSession = session;
  next();
}

function requireOwner(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.adminSession || req.adminSession.role !== 'owner') {
    res.status(403).json({error: 'Owner Super Admin privileges required.'});
    return;
  }
  next();
}

function requirePermission(perm: AdminPermission) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const session = req.adminSession;
    if (!session) {
      res.status(401).json({error: 'Unauthorized.'});
      return;
    }
    if (session.role === 'owner' || session.permissions.includes(perm)) {
      next();
      return;
    }
    res.status(403).json({error: `Missing required permission: ${perm}`});
  };
}

// ---------- Public Bootstrap & Payment Verification Routes ----------

app.get('/api/public/bootstrap', (_req, res) => {
  res.json(adminStore.getPublicBootstrap());
});

app.post('/api/payments/verify-demo', (req, res) => {
  const {userId, userName, packageId, gateway, idempotencyKey} = req.body ?? {};
  if (
    typeof userId !== 'string' ||
    typeof userName !== 'string' ||
    typeof packageId !== 'string' ||
    (gateway !== 'bkash_demo' && gateway !== 'nagad_demo' && gateway !== 'card_demo')
  ) {
    res.status(400).json({error: 'Invalid demo payment verification payload.'});
    return;
  }
  const result = adminStore.verifyDemoPurchase(
    userId,
    userName,
    packageId,
    gateway,
    typeof idempotencyKey === 'string' ? idempotencyKey : undefined
  );
  if (!result.ok) {
    res.status(result.statusCode || 400).json({error: result.error});
    return;
  }
  res.json({verified: true, isDemo: true, transaction: result.record});
});

app.post('/api/payments/manual-request', (req, res) => {
  const {userId, userName, packageId, method, senderNumber, transactionId} =
    req.body ?? {};
  if (
    typeof userId !== 'string' ||
    typeof userName !== 'string' ||
    typeof packageId !== 'string' ||
    (method !== 'bkash' && method !== 'nagad') ||
    typeof senderNumber !== 'string' ||
    typeof transactionId !== 'string'
  ) {
    res.status(400).json({error: 'Invalid manual payment submission payload.'});
    return;
  }
  const result = adminStore.submitManualPaymentRequest({
    userId,
    userName,
    packageId,
    method,
    senderNumber,
    transactionId,
  });
  if (!result.ok) {
    res.status(result.statusCode || 400).json({error: result.error});
    return;
  }
  res.json({
    ok: true,
    pendingApproval: true,
    request: result.request,
  });
});

app.post('/api/memberships/purchase', (req, res) => {
  const {userId, userName, packageId, idempotencyKey} = req.body ?? {};
  if (
    typeof userId !== 'string' ||
    typeof userName !== 'string' ||
    typeof packageId !== 'string'
  ) {
    res.status(400).json({error: 'Invalid membership purchase payload.'});
    return;
  }
  const result = adminStore.purchaseOrRenewMembership(
    userId,
    userName,
    packageId,
    typeof idempotencyKey === 'string' ? idempotencyKey : undefined
  );
  if (!result.ok) {
    res.status(result.statusCode || 400).json({error: result.error});
    return;
  }
  res.json({
    ok: true,
    membership: result.membership,
    coinsAfter: result.coinsAfter,
    transaction: result.transaction,
  });
});

app.post('/api/games/play', (req, res) => {
  const {userId, userName, gameId, entryCoins, choice} = req.body ?? {};
  if (
    typeof userId !== 'string' ||
    typeof userName !== 'string' ||
    typeof gameId !== 'string'
  ) {
    res.status(400).json({error: 'Invalid game play payload.'});
    return;
  }
  const result = adminStore.playCasualGameRound(
    userId,
    userName,
    gameId,
    Number(entryCoins ?? 0),
    typeof choice === 'string' ? choice.slice(0, 40) : undefined
  );
  if (!result.ok) {
    res.status(result.statusCode || 400).json({error: result.error});
    return;
  }
  res.json(result);
});

app.post('/api/payments/bkash/callback', (req, res) => {
  const appSecret = process.env.BKASH_APP_SECRET?.trim();
  if (!appSecret) {
    res.status(503).json({
      verified: false,
      mode: 'demo_preview',
      error: 'bKash live gateway credentials are not configured in server Secrets.',
    });
    return;
  }
  const signature = req.header('x-bkash-signature') || '';
  const expected = crypto
    .createHmac('sha256', appSecret)
    .update(JSON.stringify(req.body ?? {}))
    .digest('hex');
  if (!signature || !safeEqualStrings(signature, expected)) {
    res.status(401).json({verified: false, error: 'Invalid bKash callback signature.'});
    return;
  }
  res.json({verified: true, gateway: 'bkash_live'});
});

app.post('/api/payments/nagad/callback', (req, res) => {
  const privateKey = process.env.NAGAD_PRIVATE_KEY?.trim();
  if (!privateKey) {
    res.status(503).json({
      verified: false,
      mode: 'demo_preview',
      error: 'Nagad live gateway credentials are not configured in server Secrets.',
    });
    return;
  }
  const signature = req.header('x-nagad-signature') || '';
  const expected = crypto
    .createHmac('sha256', privateKey)
    .update(JSON.stringify(req.body ?? {}))
    .digest('hex');
  if (!signature || !safeEqualStrings(signature, expected)) {
    res.status(401).json({verified: false, error: 'Invalid Nagad callback signature.'});
    return;
  }
  res.json({verified: true, gateway: 'nagad_live'});
});

// ---------- Admin Auth Routes ----------

app.get('/api/admin/auth/status', (_req, res) => {
  res.json(adminStore.getAuthStatus());
});

app.post('/api/admin/auth/bootstrap-owner', (req, res) => {
  const {password} = req.body ?? {};
  if (typeof password !== 'string') {
    res.status(400).json({error: 'Password is required.'});
    return;
  }
  const result = adminStore.claimInitialOwner(password);
  if (!result.ok || !result.session) {
    res.status(400).json({error: result.error || 'Could not claim owner password.'});
    return;
  }
  const token = signAdminToken(result.session);
  res.json({token, session: result.session});
});

app.post('/api/admin/auth/login', (req, res) => {
  const {mode, passcode, username, password} = req.body ?? {};
  if (mode === 'owner') {
    if (typeof passcode !== 'string' || !passcode) {
      res.status(400).json({error: 'Owner passcode is required.'});
      return;
    }
    const session = adminStore.authenticateOwner(passcode);
    if (!session) {
      res.status(401).json({error: 'Invalid Owner Super Admin passcode.'});
      return;
    }
    const token = signAdminToken(session);
    res.json({token, session});
    return;
  }

  if (mode === 'staff') {
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({error: 'Staff username and password are required.'});
      return;
    }
    const session = adminStore.authenticateStaff(username, password);
    if (!session) {
      res.status(401).json({error: 'Invalid staff credentials or account disabled.'});
      return;
    }
    const token = signAdminToken(session);
    res.json({token, session});
    return;
  }

  res.status(400).json({error: 'Unsupported login mode.'});
});

app.get('/api/admin/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({session: req.adminSession});
});

app.post('/api/admin/auth/logout', requireAdmin, (req: AuthenticatedRequest, res) => {
  if (req.adminSession) {
    adminStore.appendAudit(req.adminSession, 'ADMIN_LOGOUT', 'Admin Console', 'Session closed by user.', 'info');
  }
  res.json({ok: true});
});

// ---------- Protected Admin Dashboard & Mutation Routes ----------

app.get('/api/admin/dashboard', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json(adminStore.getDashboardBundle(req.adminSession!));
});

app.post(
  '/api/admin/users/:userId/moderate',
  requireAdmin,
  requirePermission('manage_users'),
  (req: AuthenticatedRequest, res) => {
    const userId = String(req.params.userId ?? '');
    const {action, reason, suspendHours} = req.body ?? {};
    if (action !== 'suspend' && action !== 'ban' && action !== 'restore') {
      res.status(400).json({error: 'Invalid moderation action.'});
      return;
    }
    const result = adminStore.moderateUser(
      req.adminSession!,
      userId,
      action,
      String(reason ?? ''),
      typeof suspendHours === 'number' ? suspendHours : undefined
    );
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/complaints/:complaintId/resolve',
  requireAdmin,
  requirePermission('manage_users'),
  (req: AuthenticatedRequest, res) => {
    const complaintId = String(req.params.complaintId ?? '');
    const {decision, note} = req.body ?? {};
    if (decision !== 'action_taken' && decision !== 'dismissed') {
      res.status(400).json({error: 'Invalid complaint decision.'});
      return;
    }
    const result = adminStore.resolveComplaint(
      req.adminSession!,
      complaintId,
      decision,
      String(note ?? '')
    );
    if (!result.ok) {
      res.status(404).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/users/:userId/balance',
  requireAdmin,
  requirePermission('manage_balances'),
  (req: AuthenticatedRequest, res) => {
    const userId = String(req.params.userId ?? '');
    const {currency, operation, amount, reason, idempotencyKey} = req.body ?? {};
    const parsedAmount = typeof amount === 'number' ? amount : Number(amount);
    const result = adminStore.adjustUserBalance(req.adminSession!, {
      userId,
      currency,
      operation,
      amount: parsedAmount,
      reason: String(reason ?? ''),
      idempotencyKey: String(idempotencyKey ?? ''),
    });
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/packages',
  requireAdmin,
  requirePermission('manage_packages'),
  (req: AuthenticatedRequest, res) => {
    const pkg = req.body;
    const result = adminStore.upsertPackage(req.adminSession!, pkg);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/packages/:packageId/toggle',
  requireAdmin,
  requirePermission('manage_packages'),
  (req: AuthenticatedRequest, res) => {
    const packageId = String(req.params.packageId ?? '');
    adminStore.togglePackage(req.adminSession!, packageId);
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.delete(
  '/api/admin/packages/:packageId',
  requireAdmin,
  requirePermission('manage_packages'),
  (req: AuthenticatedRequest, res) => {
    const packageId = String(req.params.packageId ?? '');
    const {reason} = req.body ?? {};
    const result = adminStore.deletePackage(
      req.adminSession!,
      packageId,
      String(reason ?? '')
    );
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

// Owner-Only Manual Payment Approval & Payment Contact Settings
app.post(
  '/api/admin/payment-requests/:requestId/review',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const requestId = String(req.params.requestId ?? '');
    const {decision, note} = req.body ?? {};
    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({error: 'Decision must be approve or reject.'});
      return;
    }
    const result = adminStore.reviewManualPaymentRequest(
      req.adminSession!,
      requestId,
      decision,
      String(note ?? '')
    );
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.patch(
  '/api/admin/payment-contact-config',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const {
      ownerName,
      ownerGmail,
      bkashPersonalNumber,
      nagadPersonalNumber,
      whatsappNumber,
    } = req.body ?? {};
    const result = adminStore.updatePaymentContactConfig(req.adminSession!, {
      ownerName: String(ownerName ?? ''),
      ownerGmail: String(ownerGmail ?? ''),
      bkashPersonalNumber: String(bkashPersonalNumber ?? ''),
      nagadPersonalNumber: String(nagadPersonalNumber ?? ''),
      whatsappNumber: String(whatsappNumber ?? ''),
    });
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

// Owner-Only Financial Refund Route
app.post(
  '/api/admin/transactions/:txId/refund',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const txId = String(req.params.txId ?? '');
    const {reason} = req.body ?? {};
    const result = adminStore.refundTransaction(
      req.adminSession!,
      txId,
      String(reason ?? '')
    );
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/vip-plans',
  requireAdmin,
  requirePermission('manage_memberships'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.upsertVipPlan(req.adminSession!, req.body ?? {});
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.delete(
  '/api/admin/vip-plans/:planId',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const planId = String(req.params.planId ?? '');
    const {reason} = req.body ?? {};
    const result = adminStore.deleteVipPlan(
      req.adminSession!,
      planId,
      String(reason ?? '')
    );
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/membership-benefits',
  requireAdmin,
  requirePermission('manage_memberships'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.upsertMembershipBenefit(req.adminSession!, req.body ?? {});
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/membership-benefits/toggle',
  requireAdmin,
  requirePermission('manage_memberships'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.toggleMembershipBenefit(req.adminSession!, req.body ?? {});
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/users/:userId/membership',
  requireAdmin,
  requirePermission('manage_memberships'),
  (req: AuthenticatedRequest, res) => {
    const userId = String(req.params.userId ?? '');
    const result = adminStore.manageUserMembership(
      req.adminSession!,
      userId,
      req.body ?? {}
    );
    if (!result.ok) {
      res.status(result.statusCode || 400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/users/:userId/rewards',
  requireAdmin,
  requirePermission('manage_vip_rewards'),
  (req: AuthenticatedRequest, res) => {
    const userId = String(req.params.userId ?? '');
    const result = adminStore.updateUserRewards(req.adminSession!, userId, req.body);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/gifts',
  requireAdmin,
  requirePermission('manage_vip_rewards'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.upsertGift(req.adminSession!, req.body);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/store-items',
  requireAdmin,
  requirePermission('manage_vip_rewards'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.upsertStoreItem(req.adminSession!, req.body);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/rooms/:roomId/kick',
  requireAdmin,
  requirePermission('manage_rooms'),
  (req: AuthenticatedRequest, res) => {
    const roomId = String(req.params.roomId ?? '');
    const {userId, reason} = req.body ?? {};
    const result = adminStore.removeSpeakerFromRoom(
      req.adminSession!,
      roomId,
      String(userId ?? ''),
      String(reason ?? '')
    );
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/rooms/:roomId/moderate',
  requireAdmin,
  requirePermission('manage_rooms'),
  (req: AuthenticatedRequest, res) => {
    const roomId = String(req.params.roomId ?? '');
    const {action, reason} = req.body ?? {};
    if (action !== 'close' && action !== 'reopen' && action !== 'suspend_host') {
      res.status(400).json({error: 'Invalid room action.'});
      return;
    }
    const result = adminStore.moderateRoom(
      req.adminSession!,
      roomId,
      action,
      String(reason ?? '')
    );
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/room-reports/:reportId/resolve',
  requireAdmin,
  requirePermission('manage_rooms'),
  (req: AuthenticatedRequest, res) => {
    const reportId = String(req.params.reportId ?? '');
    const {status} = req.body ?? {};
    adminStore.resolveRoomReport(req.adminSession!, reportId, status);
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

// Owner-Only Staff Team Management
app.post(
  '/api/admin/team',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.createStaffMember(req.adminSession!, req.body);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.patch(
  '/api/admin/team/:staffId',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    const staffId = String(req.params.staffId ?? '');
    const {permissions, active} = req.body ?? {};
    const result = adminStore.updateStaffPermissions(
      req.adminSession!,
      staffId,
      Array.isArray(permissions) ? permissions : [],
      Boolean(active)
    );
    if (!result.ok) {
      res.status(404).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

// Announcements & App Config
app.post(
  '/api/admin/announcements',
  requireAdmin,
  requirePermission('manage_announcements'),
  (req: AuthenticatedRequest, res) => {
    const result = adminStore.createAnnouncement(req.adminSession!, req.body);
    if (!result.ok) {
      res.status(400).json({error: result.error});
      return;
    }
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.post(
  '/api/admin/announcements/:annId/toggle',
  requireAdmin,
  requirePermission('manage_announcements'),
  (req: AuthenticatedRequest, res) => {
    const annId = String(req.params.annId ?? '');
    adminStore.toggleAnnouncement(req.adminSession!, annId);
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

app.patch(
  '/api/admin/app-config',
  requireAdmin,
  requireOwner,
  (req: AuthenticatedRequest, res) => {
    adminStore.updateAppConfig(req.adminSession!, req.body);
    res.json(adminStore.getDashboardBundle(req.adminSession!));
  }
);

// ---------- Vite Dev Middleware / Production Static Serving ----------

app.use('/api', (_req, res) => {
  res.status(404).json({error: 'API endpoint not found.'});
});

async function startServer() {
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');

    if (!fs.existsSync(distDir) || !fs.existsSync(indexHtml)) {
      console.warn('Warning: dist/index.html not found. Run npm run build first.');
    }

    app.use(
      express.static(distDir, {
        maxAge: '7d',
        index: false,
      })
    );

    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({error: 'API endpoint not found.'});
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Sobar Jan server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`
    );
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Sobar Jan server:', err);
  process.exit(1);
});
