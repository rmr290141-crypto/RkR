import type {Language} from '../types/app.ts';

export const ADMIN_TRANSLATIONS: Record<
  Language,
  {
    portalTitle: string;
    portalSubtitle: string;
    ownerClaimTitle: string;
    ownerClaimDesc: string;
    ownerClaimBtn: string;
    loginTitle: string;
    ownerModeTab: string;
    staffModeTab: string;
    passcodeLabel: string;
    usernameLabel: string;
    passwordLabel: string;
    signInBtn: string;
    backToApp: string;
    signOut: string;
    demoBanner: string;
    tabOverview: string;
    tabUsers: string;
    tabFinance: string;
    tabRewards: string;
    tabRooms: string;
    tabTeam: string;
    tabApp: string;
    tabSecurity: string;
    ownerOnlyTag: string;
    confirmActionTitle: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    confirmBtn: string;
    cancelBtn: string;
    searchUsers: string;
    suspendBtn: string;
    banBtn: string;
    restoreBtn: string;
    createPackageBtn: string;
    deletePackageBtn: string;
    refundBtn: string;
    createStaffBtn: string;
    publishAnnouncementBtn: string;
    auditLogTitle: string;
    coinDiamondMgmtTitle: string;
    coinDiamondMgmtDesc: string;
    selectUserLabel: string;
    currentCoinsLabel: string;
    currentDiamondsLabel: string;
    addFreeBtn: string;
    deductBtn: string;
    customAmountLabel: string;
    applyBalanceBtn: string;
    txHistoryTitle: string;
    totalCoinsLabel: string;
    totalDiamondsLabel: string;
    totalPackagesLabel: string;
    totalSalesLabel: string;
    latestTransactionsTitle: string;
    pendingPaymentsTitle: string;
    approvePaymentBtn: string;
    rejectPaymentBtn: string;
    paymentNumbersTitle: string;
    savePaymentNumbersBtn: string;
    vipFullControlTitle: string;
    vipPackagesSubtab: string;
    vipBenefitsSubtab: string;
    vipMembersSubtab: string;
    vipHistorySubtab: string;
  }
> = {
  en: {
    portalTitle: 'Sobar Jan Super Admin',
    portalSubtitle: 'Server-Protected Owner & Operations Console',
    ownerClaimTitle: 'First-Run Owner Setup',
    ownerClaimDesc:
      'ADMIN_OWNER_PASSCODE is not yet set in environment Secrets. Create your initial Owner Super Admin password now (hashed on the server with scrypt).',
    ownerClaimBtn: 'Claim Owner Super Admin Access',
    loginTitle: 'Admin Console Sign In',
    ownerModeTab: 'Owner Login',
    staffModeTab: 'Staff / Moderator',
    passcodeLabel: 'Owner Passcode',
    usernameLabel: 'Staff Username',
    passwordLabel: 'Password',
    signInBtn: 'Verify & Enter Console',
    backToApp: 'Back to Sobar Jan App',
    signOut: 'Lock Console',
    demoBanner:
      'Financial records, bKash/Nagad gateway checks, and user metrics operate in Demo Preview mode until live gateway credentials and a persistent database are connected.',
    tabOverview: 'Overview',
    tabUsers: 'Users & Reports',
    tabFinance: 'Coins & Diamonds',
    tabRewards: 'VIP & Rewards',
    tabRooms: 'Live Rooms',
    tabTeam: 'Admin Team',
    tabApp: 'App & Languages',
    tabSecurity: 'Security & Audit',
    ownerOnlyTag: 'Owner Only',
    confirmActionTitle: 'Confirm Administrative Action',
    reasonLabel: 'Mandatory reason (logged in Audit Trail)',
    reasonPlaceholder: 'Enter clear justification for this action...',
    confirmBtn: 'Confirm Action',
    cancelBtn: 'Cancel',
    searchUsers: 'Search by name, handle, or SJ-ID...',
    suspendBtn: 'Suspend',
    banBtn: 'Permanent Ban',
    restoreBtn: 'Restore',
    createPackageBtn: 'New Package',
    deletePackageBtn: 'Delete',
    refundBtn: 'Refund',
    createStaffBtn: 'Add Staff Account',
    publishAnnouncementBtn: 'Publish Announcement',
    auditLogTitle: 'Immutable Administrative Audit Log',
    coinDiamondMgmtTitle: 'Coin & Diamond Balance Management',
    coinDiamondMgmtDesc:
      'Grant free or deduct custom Coins and Diamonds for any user. Verified on server with duplicate-submit protection.',
    selectUserLabel: 'Select User (Name or SJ-ID)',
    currentCoinsLabel: 'Current Coins',
    currentDiamondsLabel: 'Current Diamonds',
    addFreeBtn: 'Grant Free (+)',
    deductBtn: 'Deduct (-)',
    customAmountLabel: 'Custom Amount',
    applyBalanceBtn: 'Verify & Update Balance',
    txHistoryTitle: 'Coin & Diamond Transaction History',
    totalCoinsLabel: 'Total Coins',
    totalDiamondsLabel: 'Total Diamonds',
    totalPackagesLabel: 'Total Packages',
    totalSalesLabel: 'Total Sales Revenue',
    latestTransactionsTitle: 'Latest Transactions',
    pendingPaymentsTitle: 'bKash & Nagad Payment Verifications',
    approvePaymentBtn: 'Approve & Add Coins',
    rejectPaymentBtn: 'Reject',
    paymentNumbersTitle: 'Owner Contact, bKash, Nagad & WhatsApp Numbers',
    savePaymentNumbersBtn: 'Save Payment & Contact Numbers',
    vipFullControlTitle: 'VIP & SVIP Full Control Center',
    vipPackagesSubtab: 'Packages',
    vipBenefitsSubtab: 'SVIP 1/2/3 Benefits',
    vipMembersSubtab: 'VIP/SVIP Members',
    vipHistorySubtab: 'Membership History',
  },
  bn: {
    portalTitle: 'সবার জান সুপার অ্যাডমিন',
    portalSubtitle: 'সার্ভার-সুরক্ষিত ওনার ও অপারেশনস কনসোল',
    ownerClaimTitle: 'প্রথমবার ওনার সেটআপ',
    ownerClaimDesc:
      'এনভায়রনমেন্ট Secrets-এ ADMIN_OWNER_PASSCODE সেট করা নেই। এখন আপনার ওনার সুপার অ্যাডমিন পাসওয়ার্ড সেট করুন (সার্ভারে scrypt দিয়ে হ্যাশ করা হবে)।',
    ownerClaimBtn: 'ওনার অ্যাক্সেস সেট করুন',
    loginTitle: 'অ্যাডমিন কনসোল লগইন',
    ownerModeTab: 'ওনার লগইন',
    staffModeTab: 'সহকারী অ্যাডমিন / মডারেটর',
    passcodeLabel: 'ওনার পাসকোড',
    usernameLabel: 'স্টাফ ইউজারনেম',
    passwordLabel: 'পাসওয়ার্ড',
    signInBtn: 'যাচাই করে প্রবেশ করুন',
    backToApp: 'সবার জান অ্যাপে ফিরুন',
    signOut: 'লগআউট',
    demoBanner:
      'আসল পেমেন্ট গেটওয়ে ও স্থায়ী ডাটাবেস যুক্ত না হওয়া পর্যন্ত আর্থিক হিসাব ও বিকাশ/নগদ প্রিভিউ ডেমো মোডে চলবে।',
    tabOverview: 'ওভারভিউ',
    tabUsers: 'ইউজার ও অভিযোগ',
    tabFinance: 'কয়েন ও ডায়মন্ড',
    tabRewards: 'ভিআইপি ও পুরস্কার',
    tabRooms: 'লাইভ রুম',
    tabTeam: 'অ্যাডমিন টিম',
    tabApp: 'অ্যাপ ও ভাষা',
    tabSecurity: 'নিরাপত্তা ও অডিট',
    ownerOnlyTag: 'শুধুমাত্র ওনার',
    confirmActionTitle: 'গুরুত্বপূর্ণ পদক্ষেপ নিশ্চিত করুন',
    reasonLabel: 'আবশ্যিক কারণ (অডিট লগে সংরক্ষিত হবে)',
    reasonPlaceholder: 'এই পদক্ষেপের স্পষ্ট কারণ লিখুন...',
    confirmBtn: 'নিশ্চিত করুন',
    cancelBtn: 'বাতিল',
    searchUsers: 'নাম, হ্যান্ডেল বা SJ-ID দিয়ে খুঁজুন...',
    suspendBtn: 'সাময়িক স্থগিত',
    banBtn: 'স্থায়ী ব্যান',
    restoreBtn: 'পুনরুদ্ধার',
    createPackageBtn: 'নতুন প্যাকেজ',
    deletePackageBtn: 'ডিলিট',
    refundBtn: 'রিফান্ড',
    createStaffBtn: 'নতুন স্টাফ অ্যাকাউন্ট',
    publishAnnouncementBtn: 'ঘোষণা প্রকাশ করুন',
    auditLogTitle: 'অ্যাডমিন অডিট লগ',
    coinDiamondMgmtTitle: 'কয়েন ও ডায়মন্ড ব্যালেন্স ম্যানেজমেন্ট',
    coinDiamondMgmtDesc:
      'যেকোনো ইউজারকে ফ্রি কয়েন বা ডায়মন্ড দিন অথবা কমান। প্রতিটি পরিবর্তন সার্ভারে যাচাই ও ডুপ্লিকেট সুরক্ষিত।',
    selectUserLabel: 'ইউজার নির্বাচন করুন (নাম বা SJ-ID)',
    currentCoinsLabel: 'বর্তমান কয়েন',
    currentDiamondsLabel: 'বর্তমান ডায়মন্ড',
    addFreeBtn: 'ফ্রি যোগ (+)',
    deductBtn: 'ব্যালেন্স কমান (-)',
    customAmountLabel: 'কাস্টম পরিমাণ লিখুন',
    applyBalanceBtn: 'যাচাই করে ব্যালেন্স আপডেট করুন',
    txHistoryTitle: 'কয়েন ও ডায়মন্ড লেনদেনের ইতিহাস',
    totalCoinsLabel: 'মোট কয়েন',
    totalDiamondsLabel: 'মোট ডায়মন্ড',
    totalPackagesLabel: 'মোট প্যাকেজ',
    totalSalesLabel: 'মোট বিক্রয় আয়',
    latestTransactionsTitle: 'সর্বশেষ লেনদেন',
    pendingPaymentsTitle: 'বিকাশ ও নগদ পেমেন্ট যাচাই (অনুমোদন বাকি)',
    approvePaymentBtn: 'যাচাই ও কয়েন যোগ করুন',
    rejectPaymentBtn: 'বাতিল করুন',
    paymentNumbersTitle: 'ওনার তথ্য, বিকাশ, নগদ ও হোয়াটসঅ্যাপ নম্বর',
    savePaymentNumbersBtn: 'নম্বর ও যোগাযোগের তথ্য সেভ করুন',
    vipFullControlTitle: 'VIP ও SVIP পূর্ণ নিয়ন্ত্রণ প্যানেল',
    vipPackagesSubtab: 'প্যাকেজ সমূহ',
    vipBenefitsSubtab: 'SVIP ১/২/৩ সুবিধা',
    vipMembersSubtab: 'সদস্য তালিকা',
    vipHistorySubtab: 'লেনদেনের ইতিহাস',
  },
};
