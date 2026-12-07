import {Language} from '../types/app';

export interface TranslationBundle {
  appName: string;
  appNative: string;
  navHome: string;
  navMessages: string;
  navRooms: string;
  navProfile: string;
  demoBannerTitle: string;
  demoBannerBody: string;
  loginTitle: string;
  registerTitle: string;
  loginSubtitle: string;
  emailOrPhone: string;
  password: string;
  fullName: string;
  countryLabel: string;
  signInBtn: string;
  createAccountBtn: string;
  continueDemoBtn: string;
  switchToRegister: string;
  switchToLogin: string;
  authDemoNote: string;
  featuredRoomLabel: string;
  enterRoom: string;
  liveRoomsHeading: string;
  momentsHeading: string;
  quickActionsHeading: string;
  seeAll: string;
  sendGift: string;
  likeLabel: string;
  commentLabel: string;
  searchPlaceholder: string;
  allCategories: string;
  takeSeat: string;
  leaveSeat: string;
  muteMic: string;
  unmuteMic: string;
  roomChatPlaceholder: string;
  sendBtn: string;
  audioCallPreview: string;
  videoCallPreview: string;
  callArchitectureNote: string;
  messagesTitle: string;
  friendsTab: string;
  familyTab: string;
  requestsTab: string;
  walletTitle: string;
  coinsLabel: string;
  diamondsLabel: string;
  serverLockedNote: string;
  demoTopUpTitle: string;
  mockCheckoutNotice: string;
  txHistoryTitle: string;
  exchangeDiamondsBtn: string;
  withdrawPreviewBtn: string;
  withdrawDisabledReason: string;
  storeTitle: string;
  vipTitle: string;
  gamesTitle: string;
  earningsTitle: string;
  earningsDemoTag: string;
  notificationsTitle: string;
  markAllRead: string;
  settingsTitle: string;
  languageLabel: string;
  securityLabel: string;
  privacyLabel: string;
  architectureLabel: string;
  signOutBtn: string;
  followers: string;
  following: string;
  visitors: string;
  friends: string;
  family: string;
  badgesMedalsCrowns: string;
  userItems: string;
  levelLabel: string;
  xpLabel: string;
  equipped: string;
  equip: string;
  owned: string;
  buyNow: string;
  activeLabel: string;
  activateDemo: string;
  editBio: string;
  saveChanges: string;
  cancel: string;
  close: string;
  copiedId: string;
  copyId: string;
  choosePhotoLabel: string;
  photoSelectedMsg: string;
  photoSizeError: string;
  removePhotoBtn: string;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    appName: 'Sobar Jan',
    appNative: 'সবার জান',
    navHome: 'Home',
    navMessages: 'Messages',
    navRooms: 'Live Rooms',
    navProfile: 'Profile',
    demoBannerTitle: 'Demo Preview Mode',
    demoBannerBody:
      'All balances, payments, gifts, earnings, and sign-in sessions are simulated demo data. Real transactions and withdrawals require a verified backend server.',
    loginTitle: 'Welcome back to Sobar Jan',
    registerTitle: 'Join Sobar Jan Community',
    loginSubtitle: 'International social & voice rooms in Bengali and English.',
    emailOrPhone: 'Email or phone number',
    password: 'Password',
    fullName: 'Display name',
    countryLabel: 'Country / City',
    signInBtn: 'Sign in (Demo)',
    createAccountBtn: 'Create Demo Account',
    continueDemoBtn: 'Continue with Preset Demo Profile',
    switchToRegister: 'New here? Create an account',
    switchToLogin: 'Already have an account? Sign in',
    authDemoNote:
      'Demo authentication UI only — passwords and sessions are not persisted to a live auth server.',
    featuredRoomLabel: 'Featured Voice Lounge',
    enterRoom: 'Join Voice Room',
    liveRoomsHeading: 'Live Voice Rooms',
    momentsHeading: 'Community Moments',
    quickActionsHeading: 'Explore Sobar Jan',
    seeAll: 'See all',
    sendGift: 'Send Gift',
    likeLabel: 'Like',
    commentLabel: 'Reply',
    searchPlaceholder: 'Search people, rooms, or ID...',
    allCategories: 'All',
    takeSeat: 'Take Seat',
    leaveSeat: 'Leave Mic',
    muteMic: 'Mute',
    unmuteMic: 'Unmute',
    roomChatPlaceholder: 'Say hello to the room...',
    sendBtn: 'Send',
    audioCallPreview: 'Audio Call',
    videoCallPreview: 'Video Call',
    callArchitectureNote:
      'Signaling hook ready: WebRTC peer transport & TURN/SFU credentials connect here once backend RTC server is deployed.',
    messagesTitle: 'Messages',
    friendsTab: 'Friends',
    familyTab: 'Family',
    requestsTab: 'Requests',
    walletTitle: 'Wallet & Ledger',
    coinsLabel: 'Coins',
    diamondsLabel: 'Diamonds',
    serverLockedNote:
      'Client balance editing is disabled. Only signed demo ledger actions can update values in this preview.',
    demoTopUpTitle: 'Demo Coin Packs (Mock Checkout)',
    mockCheckoutNotice:
      'Mock payment flow only — no real bKash, Nagad, or card charges occur.',
    txHistoryTitle: 'Transaction History',
    exchangeDiamondsBtn: 'Convert 100 Diamonds → 80 Demo Coins',
    withdrawPreviewBtn: 'Withdrawal Preview (Requires Backend)',
    withdrawDisabledReason:
      'Withdrawals are disabled in demo mode. Real payouts require KYC verification and server-side payout rails.',
    storeTitle: 'Item Store',
    vipTitle: 'VIP & SVIP Club',
    gamesTitle: 'Game Lobby',
    earningsTitle: 'Creator Earnings',
    earningsDemoTag: 'DEMO DATA ONLY — NOT REAL PAYOUTS',
    notificationsTitle: 'Notifications',
    markAllRead: 'Mark all read',
    settingsTitle: 'Account & Security',
    languageLabel: 'App Language',
    securityLabel: 'Security & Sessions',
    privacyLabel: 'Privacy Controls',
    architectureLabel: 'Backend & Real-Time Readiness',
    signOutBtn: 'Sign Out to Auth Screen',
    followers: 'Followers',
    following: 'Following',
    visitors: 'Visitors',
    friends: 'Friends',
    family: 'Family',
    badgesMedalsCrowns: 'Badges, Medals & Crowns',
    userItems: 'Your Items',
    levelLabel: 'Level',
    xpLabel: 'Experience',
    equipped: 'Equipped',
    equip: 'Equip',
    owned: 'Owned',
    buyNow: 'Get',
    activeLabel: 'Active',
    activateDemo: 'Activate Demo',
    editBio: 'Edit Bio',
    saveChanges: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    copiedId: 'ID Copied',
    copyId: 'Copy ID',
    choosePhotoLabel: 'Choose your profile photo',
    photoSelectedMsg: 'Profile photo selected successfully',
    photoSizeError: 'Please keep the image size under 1 MB',
    removePhotoBtn: 'Reset Photo',
  },
  bn: {
    appName: 'Sobar Jan',
    appNative: 'সবার জান',
    navHome: 'হোম',
    navMessages: 'মেসেজ',
    navRooms: 'লাইভ রুম',
    navProfile: 'প্রোফাইল',
    demoBannerTitle: 'ডেমো প্রিভিউ মোড',
    demoBannerBody:
      'এখানে দেখানো ব্যালেন্স, পেমেন্ট, গিফট, আয় ও লগইন শুধুমাত্র ডেমো ডাটা। আসল লেনদেন ও উত্তোলনের জন্য নিরাপদ ব্যাকএন্ড সার্ভার প্রয়োজন।',
    loginTitle: 'সবার জান-এ স্বাগতম',
    registerTitle: 'সবার জান কমিউনিটিতে যোগ দিন',
    loginSubtitle: 'বাংলা ও ইংরেজিতে আন্তর্জাতিক ভয়েস চ্যাট এবং সোশ্যাল নেটওয়ার্ক।',
    emailOrPhone: 'ইমেইল বা মোবাইল নম্বর',
    password: 'পাসওয়ার্ড',
    fullName: 'প্রদর্শন নাম',
    countryLabel: 'দেশ / শহর',
    signInBtn: 'লগইন করুন (ডেমো)',
    createAccountBtn: 'ডেমো অ্যাকাউন্ট খুলুন',
    continueDemoBtn: 'প্রিসেট ডেমো প্রোফাইল দিয়ে ঢুকুন',
    switchToRegister: 'নতুন ব্যবহারকারী? অ্যাকাউন্ট খুলুন',
    switchToLogin: 'আগেই অ্যাকাউন্ট আছে? লগইন করুন',
    authDemoNote:
      'এটি শুধুমাত্র ডেমো লগইন ইন্টারফেস — কোনো আসল অথেনটিকেশন সার্ভারে তথ্য সংরক্ষিত হচ্ছে না।',
    featuredRoomLabel: 'সেরা ভয়েস লাউঞ্জ',
    enterRoom: 'রুমে প্রবেশ করুন',
    liveRoomsHeading: 'লাইভ ভয়েস রুম',
    momentsHeading: 'কমিউনিটি পোস্ট',
    quickActionsHeading: 'সবার জান এক্সপ্লোর করুন',
    seeAll: 'সব দেখুন',
    sendGift: 'গিফট পাঠান',
    likeLabel: 'পছন্দ',
    commentLabel: 'মন্তব্য',
    searchPlaceholder: 'মানুষ, রুম বা আইডি খুঁজুন...',
    allCategories: 'সব',
    takeSeat: 'সিটে বসুন',
    leaveSeat: 'মাইক ছাড়ুন',
    muteMic: 'মিউট',
    unmuteMic: 'আনমিউট',
    roomChatPlaceholder: 'রুমে সবাইকে কিছু লিখুন...',
    sendBtn: 'পাঠান',
    audioCallPreview: 'অডিও কল',
    videoCallPreview: 'ভিডিও কল',
    callArchitectureNote:
      'সিগন্যালিং হুক প্রস্তুত: ব্যাকএন্ড RTC সার্ভার যুক্ত হলে এখানে সরাসরি WebRTC অডিও ও ভিডিও কল চালু হবে।',
    messagesTitle: 'মেসেজসমূহ',
    friendsTab: 'বন্ধু',
    familyTab: 'ফ্যামিলি',
    requestsTab: 'রিকোয়েস্ট',
    walletTitle: 'ওয়ালেট ও হিসাব',
    coinsLabel: 'কয়েন',
    diamondsLabel: 'ডায়মন্ড',
    serverLockedNote:
      'ক্লায়েন্ট থেকে সরাসরি ব্যালেন্স পরিবর্তন বন্ধ রাখা হয়েছে। শুধুমাত্র ডেমো লেজার অ্যাকশনের মাধ্যমে মান আপডেট হয়।',
    demoTopUpTitle: 'ডেমো কয়েন প্যাক (মক চেকআউট)',
    mockCheckoutNotice:
      'এটি মক পেমেন্ট ফ্লো — কোনো আসল বিকাশ, নগদ বা কার্ড চার্জ কাটা হবে না।',
    txHistoryTitle: 'লেনদেনের ইতিহাস',
    exchangeDiamondsBtn: '১০০ ডায়মন্ড → ৮০ ডেমো কয়েন রূপান্তর',
    withdrawPreviewBtn: 'উত্তোলন প্রিভিউ (ব্যাকএন্ড প্রয়োজন)',
    withdrawDisabledReason:
      'ডেমো মোডে টাকা উত্তোলন বন্ধ আছে। আসল পেআউটের জন্য KYC ও সার্ভার-সাইড পেমেন্ট গেটওয়ে প্রয়োজন।',
    storeTitle: 'আইটেম স্টোর',
    vipTitle: 'ভিআইপি ও এসভিআইপি ক্লাব',
    gamesTitle: 'গেম জোন',
    earningsTitle: 'ক্রিয়েটর আয় ড্যাশবোর্ড',
    earningsDemoTag: 'শুধুমাত্র ডেমো ডাটা — আসল আয় নয়',
    notificationsTitle: 'নোটিফিকেশন',
    markAllRead: 'সব পড়া হয়েছে',
    settingsTitle: 'অ্যাকাউন্ট ও নিরাপত্তা',
    languageLabel: 'অ্যাপের ভাষা',
    securityLabel: 'নিরাপত্তা ও সেশন',
    privacyLabel: 'প্রাইভেসি সেটিংস',
    architectureLabel: 'ব্যাকএন্ড ও রিয়েল-টাইম প্রস্তুতি',
    signOutBtn: 'সাইন আউট করে লগইন স্ক্রিনে যান',
    followers: 'ফলোয়ার',
    following: 'ফলোয়িং',
    visitors: 'ভিজিটর',
    friends: 'বন্ধু',
    family: 'ফ্যামিলি',
    badgesMedalsCrowns: 'ব্যাজ, মেডেল ও ক্রাউন',
    userItems: 'আপনার আইটেম',
    levelLabel: 'লেভেল',
    xpLabel: 'অভিজ্ঞতা (XP)',
    equipped: 'ব্যবহৃত',
    equip: 'ব্যবহার করুন',
    owned: 'সংগ্রহীত',
    buyNow: 'সংগ্রহ',
    activeLabel: 'সক্রিয়',
    activateDemo: 'ডেমো চালু করুন',
    editBio: 'বায়ো এডিট',
    saveChanges: 'সংরক্ষণ',
    cancel: 'বাতিল',
    close: 'বন্ধ',
    copiedId: 'আইডি কপি হয়েছে',
    copyId: 'আইডি কপি',
    choosePhotoLabel: 'নিজের প্রোফাইল ছবি নির্বাচন করুন',
    photoSelectedMsg: 'ছবি নির্বাচন করা হয়েছে',
    photoSizeError: 'ছবির সাইজ ১ MB-এর মধ্যে রাখুন',
    removePhotoBtn: 'ছবি সরান',
  },
};
