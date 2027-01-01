import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { loadStoredArray, saveStoredValue } from '../utils/safeStorage';
import { offlineEngine, type OfflineQueuedOperation } from '../services/offlineEngine';
import {
  LoginTheme,
  UserRole,
  User,
  Room,
  Booking,
  BookingPaymentDetails,
  Payment,
  Invoice,
  RoomServiceItem,
  Order,
  ChatMessage,
  NotificationItem,
  AuditLog,
  HotelBranch,
  StaffMember,
  UploadHistoryItem,
  CurrencyCode,
  ReceptionLoginCode,
  HotelAccountDetail,
  ExportModule,
  RestorePoint,
  ThemeEngineConfig,
  ThemeHistorySnapshot,
  TypingStatusInfo,
  PortalType,
  PendingDestination,
  ManagerAccount,
  ManagerAccountStatus,
  ManagerAccountAuditEntry,
  ManagerAuditAction,
  ManagerAuthSession,
  StaffAttendanceRecord,
  StaffRosterEntry,
  ReceptionAccount,
  ReceptionAccountStatus,
  ReceptionAccountAuditEntry,
  ReceptionAuditAction,
  ReceptionAuthSession,
  HotelActivitySchedule,
  LiveModuleConfig,
  LiveModuleAuditEntry,
  LiveModuleStatus,
  LiveModuleCategory
} from '../types';
import {
  buildSampleGalleryImagesForHotel,
  ensureTenImagesPerRoom,
  ensureTwentyRoomsForBranch,
  seedTwentyRoomsPerHotel
} from '../data/hotelRoomsSeed';
import { INITIAL_LIVE_MODULES, bumpSemver, formatModuleTimestamp, resolveModuleIdForTab } from '../data/liveModules';
import { getHotelId, isSameHotel, persistHotelPartition, removeHotelPartition, resolveScopedHotelBranch } from '../utils/hotelIsolation';
import {
  generateManagerUid,
  isManagerUidFormat,
  generateReceptionUid,
  isReceptionUidFormat,
  generateTemporaryPassword,
  DEFAULT_ROLE_PASSWORD,
  hashPasswordPBKDF2,
  verifyPasswordPBKDF2,
  validatePasswordStrength,
  checkAccountLockout,
  MAX_FAILED_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  PBKDF2_ITERATIONS
} from '../services/managerAuthService';
import { useFirebase } from './FirebaseContext';
import { chatAudio } from '../services/chatAudioService';
import { realTimeSync } from '../services/realTimeSyncService';
import {
  loadThemeEngineConfig,
  saveThemeEngineConfig,
  loadThemeHistory,
  applyThemeTokensToDOM,
  validateThemeConfig
} from '../services/themeEngine';
import { DEFAULT_THEME_ENGINE_CONFIG } from '../data/themeMotionProfiles';
import {
  INITIAL_ROOMS,
  INITIAL_BOOKINGS,
  INITIAL_PAYMENTS,
  INITIAL_INVOICES,
  INITIAL_SERVICES,
  INITIAL_BRANCHES,
  INITIAL_STAFF,
  INITIAL_LOGIN_CODES,
  INITIAL_HOTEL_ACCOUNTS,
  INITIAL_EXPORT_MODULES,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_HOTEL_SCHEDULES
} from '../data/initialData';

// Currency exchange rates relative to Nigerian Naira (NGN - Base 1.0)
export const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; rate: number; name: string }> = {
  NGN: { symbol: '₦', rate: 1.0, name: 'Nigerian Naira (NGN)' },
  USD: { symbol: '$', rate: 1 / 1500, name: 'US Dollar (USD)' },
  EUR: { symbol: '€', rate: 1 / 1650, name: 'Euro (EUR)' },
  GBP: { symbol: '£', rate: 1 / 1920, name: 'British Pound (GBP)' }
};

interface AppContextType {
  // Theme & Session State
  loginTheme: LoginTheme;
  setLoginTheme: (theme: LoginTheme) => void;
  themeEngineConfig: ThemeEngineConfig;
  setThemeEngineConfig: React.Dispatch<React.SetStateAction<ThemeEngineConfig>>;
  themeHistory: ThemeHistorySnapshot[];
  applyThemeEngineConfig: (config: ThemeEngineConfig, label?: string) => void;
  rollbackThemeEngineConfig: () => boolean;
  resetThemeEngineDefaults: () => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean | ((prev: boolean) => boolean)) => void;
  isLoggedIn: boolean;
  setIsLoggedIn: (loggedIn: boolean) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  activePortal: PortalType;
  setActivePortal: (portal: PortalType) => void;
  loginToPortal: (portal: PortalType) => void;
  pendingDestination: PendingDestination | null;
  setPendingDestination: (dest: PendingDestination | null) => void;
  pendingServiceFilter: string | null;
  setPendingServiceFilter: (filter: string | null) => void;
  currentUser: User;
  setCurrentUser: (user: User | ((prev: User) => User)) => void;

  // Currency Handling (Default Naira ₦)
  selectedCurrency: CurrencyCode;
  currency: CurrencyCode;
  setSelectedCurrency: (currency: CurrencyCode) => void;
  formatCurrency: (amountInNgn: number) => string;
  convertCurrency: (amountInNgn: number) => { value: number; formatted: string; symbol: string };

  // Branch Selection & Filtering
  selectedBranch: string;
  setSelectedBranch: (branch: string) => void;
  lockedHotelBranch: string;
  activeBranches: HotelBranch[];

  // Domain Collections
  rooms: Room[];
  bookings: Booking[];
  payments: Payment[];
  transactions: Payment[];
  invoices: Invoice[];
  orders: Order[];
  chatMessages: ChatMessage[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  branches: HotelBranch[];
  staff: StaffMember[];
  roomServices: RoomServiceItem[];
  schedules: HotelActivitySchedule[];
  categories: string[];
  uploadHistory: UploadHistoryItem[];
  loginCodes: ReceptionLoginCode[];
  hotelAccounts: HotelAccountDetail[];
  exportModules: ExportModule[];
  liveModules: LiveModuleConfig[];
  moduleAuditLogs: LiveModuleAuditEntry[];
  restorePoints: RestorePoint[];

  // User Actions
  updateCurrentUser: (userData: Partial<User>) => void;

  // Real-Time Live Room & Check-In / Check-Out Sync
  liveCheckInRoom: (roomId: string, guestName?: string, bookingId?: string) => void;
  liveCheckOutRoom: (roomId: string) => void;
  toggleRoomStatus: (roomId: string, newStatus: Room['status']) => void;
  updateRoomStatus: (roomId: string, newStatus: Room['status']) => void;
  updateRoomPriceAndCategory: (roomId: string, price: number, category: string, branch?: string) => void;
  updateRoomDetails: (roomId: string, updates: Partial<Omit<Room, 'id' | 'branch'>>) => void;
  addRoom: (room: Omit<Room, 'id'>) => void;
  deleteRoom: (id: string) => void;

  // Booking & Reservation Actions
  addBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'qrCode'>) => Booking;
  submitGuestBookingRequest: (params: {
    guestName: string;
    guestEmail?: string;
    whatsappNumber: string;
    ninNumber: string;
    addressLga: string;
    state: string;
    nationality: string;
    arrivalTime: string;
    arrivalDate: string;
    checkOut: string;
    nights: number;
    room: Room;
    branch: string;
    totalGuests?: number;
    specialRequests?: string;
  }) => Booking;
  acceptBookingWithPaymentDetails: (
    bookingId: string,
    details: Omit<BookingPaymentDetails, 'sentAt' | 'sentBy'>
  ) => Booking | null;
  submitPaymentEvidenceToChat: (
    bookingId: string,
    params: { receiptImageUrl: string; fileName?: string; reference?: string; note?: string }
  ) => boolean;
  confirmBookingPaymentAndReserve: (bookingId: string) => Booking | null;
  guestCheckInBooking: (bookingId: string) => { ok: boolean; error?: string };
  guestCheckOutBooking: (bookingId: string) => { ok: boolean; error?: string };
  updateBookingStatus: (id: string, status: Booking['status']) => void;
  cancelBooking: (id: string) => void;
  transferBookingRoom: (bookingId: string, newRoomNumber: string) => boolean;

  // Payment & Nigerian Ledger Actions
  addPayment: (payment: Omit<Payment, 'id' | 'date' | 'reference'>) => Payment;
  hotelAccountsList: HotelAccountDetail[];
  updateHotelAccount: (id: string, data: Partial<HotelAccountDetail>) => void;
  toggleHotelAccountStatus: (id: string, target: 'reception' | 'guest') => void;
  addHotelAccount: (account: Omit<HotelAccountDetail, 'id'>) => void;

  // Branch & Staff Management (Super Admin & HR)
  toggleBranchStatus: (branchId: string) => void;
  addBranch: (branch: Omit<HotelBranch, 'id'>) => void;
  updateBranch: (branchId: string, data: Partial<Omit<HotelBranch, 'id'>>) => void;
  deleteBranch: (branchId: string, removeLinkedAccounts?: boolean) => Promise<{ cloudDeleted: boolean }>;
  updateStaffMember: (staffId: string, data: Partial<StaffMember>) => void;
  addStaffMember: (staff: Omit<StaffMember, 'id'>) => void;
  deleteStaffMember: (staffId: string) => void;
  payStaffMember: (staffId: string) => void;
  payAllStaffInBranch: (branchName: string) => void;

  // Reception Code Generator Hub
  generateLoginCode: (branch: string, assignedStaffName: string, role?: 'reception' | 'admin_staff') => ReceptionLoginCode;
  revokeLoginCode: (codeId: string) => void;
  validateLoginCode: (code: string, branch: string) => boolean;

  // Manager Role Creation & Account Generation Engine (Super Admin Only)
  managerAccounts: ManagerAccount[];
  managerAuditLogs: ManagerAccountAuditEntry[];
  authenticatedManager: ManagerAuthSession | null;
  staffAttendance: StaffAttendanceRecord[];
  createManagerAccount: (params: {
    fullName: string;
    phone: string;
    email?: string;
    branch: string;
    status?: ManagerAccountStatus;
    notes?: string;
    preferredUid?: string;
  }) => Promise<{ account: ManagerAccount; temporaryPassword: string; cloudSynced: boolean }>;
  setManagerAccountStatus: (managerUid: string, status: ManagerAccountStatus, reason?: string) => Promise<void>;
  resetManagerPassword: (managerUid: string) => Promise<{ account: ManagerAccount; temporaryPassword: string; cloudSynced: boolean } | null>;
  reassignManagerBranch: (managerUid: string, newBranch: string) => Promise<void>;
  updateManagerAccount: (
    managerUid: string,
    patch: {
      fullName?: string;
      phone?: string;
      email?: string;
      branch?: string;
      notes?: string;
      status?: ManagerAccountStatus;
    }
  ) => Promise<ManagerAccount | null>;
  authenticateManager: (uid: string, password: string) => Promise<{
    ok: boolean;
    error?: string;
    mustChangePassword?: boolean;
    session?: ManagerAuthSession;
  }>;
  changeManagerPassword: (
    managerUid: string,
    currentPassword: string,
    newPassword: string,
    completeLogin?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutManagerSession: () => void;
  recordStaffAttendance: (staffId: string, status: StaffAttendanceRecord['status'], checkOut?: boolean) => void;
  staffCheckIn: (staffId: string, note?: string, method?: 'self' | 'reception' | 'manager') => { ok: boolean; error?: string; record?: StaffAttendanceRecord };
  staffCheckOut: (staffId: string, note?: string, method?: 'self' | 'reception' | 'manager') => { ok: boolean; error?: string; record?: StaffAttendanceRecord };
  staffRosters: StaffRosterEntry[];
  upsertRosterEntry: (entry: Omit<StaffRosterEntry, 'id' | 'updatedAt' | 'status'> & { id?: string; status?: 'draft' | 'published' }) => StaffRosterEntry;
  deleteRosterEntry: (entryId: string) => void;
  postRosterToReception: (branchName?: string) => { count: number; branch: string };

  // Reception Staff UID Generation & Authentication Engine (Manager / Super Admin)
  receptionAccounts: ReceptionAccount[];
  receptionAuditLogs: ReceptionAccountAuditEntry[];
  authenticatedReception: ReceptionAuthSession | null;
  createReceptionAccount: (params: {
    fullName: string;
    phone: string;
    email?: string;
    branch: string;
    status?: ReceptionAccountStatus;
    notes?: string;
    staffMemberId?: string;
    preferredUid?: string;
  }) => Promise<{ account: ReceptionAccount; temporaryPassword: string; cloudSynced: boolean }>;
  setReceptionAccountStatus: (receptionUid: string, status: ReceptionAccountStatus, reason?: string) => Promise<void>;
  resetReceptionPassword: (receptionUid: string) => Promise<{ account: ReceptionAccount; temporaryPassword: string; cloudSynced: boolean } | null>;
  authenticateReception: (uid: string, password: string) => Promise<{
    ok: boolean;
    error?: string;
    mustChangePassword?: boolean;
    session?: ReceptionAuthSession;
  }>;
  changeReceptionPassword: (
    receptionUid: string,
    currentPassword: string,
    newPassword: string,
    completeLogin?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutReceptionSession: () => void;

  // Export Center & Global Modules
  toggleModuleFreeze: (moduleId: string) => void;
  toggleExportModuleStatus: (moduleId: string) => void;
  upgradeModule: (moduleId: string) => void;
  upgradeModuleVersion: (moduleId: string) => void;
  backupModuleZip: (moduleId: string) => void;
  downloadModuleZip: (moduleId: string) => void;
  backupAllModulesZip: () => void;

  // Super Admin Live Modules Governance Hub
  toggleLiveModuleFreeze: (moduleId: string, reason?: string) => void;
  setLiveModuleStatus: (moduleId: string, status: LiveModuleStatus, note?: string) => void;
  toggleLiveModuleVisibility: (moduleId: string) => void;
  updateLiveModule: (moduleId: string, patch: Partial<Pick<LiveModuleConfig, 'name' | 'description' | 'version' | 'category' | 'targetPortals' | 'endpoint' | 'releaseNotes' | 'maintenanceNote' | 'visibleInNav'>>) => void;
  upgradeLiveModule: (moduleId: string, bumpType: 'patch' | 'minor' | 'major', releaseNotes?: string) => void;
  replaceLiveModule: (moduleId: string, replacement: { name: string; code: string; version: string; endpoint: string; description: string; reason: string }) => void;
  addLiveModule: (mod: { name: string; code: string; description: string; version: string; category: LiveModuleCategory; targetPortals: PortalType[]; routeTab: string; endpoint: string }) => LiveModuleConfig;
  deleteLiveModule: (moduleId: string) => void;
  resetLiveModule: (moduleId: string) => void;
  resetAllLiveModules: () => void;
  getLiveModuleForTab: (tab: string) => LiveModuleConfig | undefined;

  // Cloud Restore Snapshots
  createRestorePoint: (name: string) => void;
  restoreToSnapshot: (id: string) => void;

  // Omni-Media Support & Chat Center
  sendRichChatMessage: (params: {
    content: string;
    recipientRole: UserRole;
    recipientId?: string;
    recipientName?: string;
    branch?: string;
    channel?: string;
    broadcastTarget?: string;
    type?: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note';
    messageType?: string;
    mediaUrl?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
  }) => void;
  sendChatMessage: (params: {
    senderId?: string;
    senderName?: string;
    senderRole?: UserRole;
    recipientId?: string;
    recipientName?: string;
    recipientRole?: UserRole;
    text?: string;
    content?: string;
    messageType?: string;
    type?: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note' | 'contact' | 'call';
    mediaUrl?: string;
    attachmentUrl?: string;
    attachmentType?: 'image' | 'receipt' | 'document';
    bookingId?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
    replyTo?: { id: string; senderName: string; content: string; type?: string };
    locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
    contactData?: { name: string; role: string; phone: string; branch: string };
    callData?: { type: 'voice' | 'video'; duration?: string; status: 'missed' | 'completed' | 'declined' };
    branch?: string;
    channel?: string;
    broadcastTarget?: string;
  }) => void;
  sendMessage: (content: string, recipientRole: UserRole, type?: 'text' | 'image' | 'voice' | 'file', mediaUrl?: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  toggleStarMessage: (messageId: string) => void;
  clearChatMessages: (channelOrTarget?: string) => void;
  deleteChatMessage: (messageId: string, deleteForEveryone: boolean) => void;
  deleteChatMessageForEveryone: (messageId: string) => void;
  deleteChatMessageForMe: (messageId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markNotificationsAsRead: () => void;
  typingStatus: { [channelKey: string]: TypingStatusInfo | undefined };
  setTypingStatus: React.Dispatch<React.SetStateAction<{ [channelKey: string]: TypingStatusInfo | undefined }>>;

  // Gallery & Image Management
  addCategory: (categoryName: string) => void;
  deleteCategory: (categoryName: string) => void;
  updateRoomMediaAndPricing: (params: {
    roomId?: string;
    category: string;
    pricePerNight: number;
    weekendPrice?: number;
    holidayPrice?: number;
    images: string[];
    coverImage?: string;
    tour360Url?: string;
    tour360Type?: 'panorama' | 'video';
    description?: string;
    branch?: string;
  }) => void;
  deleteRoomImage: (roomId: string, imageUrl: string) => void;
  approveRoomUpload: (historyId: string) => void;

  // Room Service Orders & Per-Hotel Items / Activity Schedules
  addOrder: (order: Omit<Order, 'id' | 'createdAt' | 'status'>) => void;
  updateOrderStatus: (id: string, status: Order['status']) => void;
  addRoomServiceItem: (data: Omit<RoomServiceItem, 'id' | 'hotelId' | 'rating'>) => RoomServiceItem;
  updateRoomServiceItem: (id: string, updates: Partial<RoomServiceItem>) => void;
  deleteRoomServiceItem: (id: string) => void;
  addHotelSchedule: (data: Omit<HotelActivitySchedule, 'id' | 'hotelId' | 'createdBy' | 'createdAt'>) => HotelActivitySchedule;
  updateHotelSchedule: (
    id: string,
    updates: Partial<Pick<HotelActivitySchedule, 'title' | 'category' | 'date' | 'startTime' | 'endTime' | 'location' | 'description' | 'status'>>
  ) => void;
  deleteHotelSchedule: (id: string) => void;

  // Guest Cart Drawer State
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;

  // UI & System Modals/Actions
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  toggleSidebarCollapsed: () => void;
  isOfflineMode: boolean;
  setIsOfflineMode: (val: boolean) => void;
  toggleOfflineMode: () => void;
  isSyncing: boolean;
  lastSyncTime: string;
  triggerSync: () => void;
  isRefreshing: boolean;
  triggerRefresh: () => void;

  // Modal States
  showSyncModal: boolean;
  setShowSyncModal: (show: boolean) => void;
  showQRScanner: boolean;
  setShowQRScanner: (show: boolean) => void;
  showExportModal: boolean;
  setShowExportModal: (show: boolean) => void;
  exportData: { title: string; type: string; payload: any } | null;
  triggerExport: (title: string, type: string, payload: any) => void;

  // Counters
  unreadMessageCount: number;
  unreadNotificationCount: number;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

let uniqueCounter = 1;
export const getUniqueId = (prefix: string = 'id') => 
  `${prefix}-${Date.now()}-${uniqueCounter++}-${Math.random().toString(36).substring(2, 7)}`;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme & 3D Motion Execution Engine State
  const [themeEngineConfig, setThemeEngineConfig] = useState<ThemeEngineConfig>(() => loadThemeEngineConfig());
  const [themeHistory, setThemeHistory] = useState<ThemeHistorySnapshot[]>(() => loadThemeHistory());

  // Theme & Session Persistence - Prevents automatic terminal quitting
  const [loginTheme, setLoginThemeState] = useState<LoginTheme>(() => {
    try {
      const saved = localStorage.getItem('m2_loginTheme');
      return (saved as LoginTheme) || themeEngineConfig.authThemeId || 'purple';
    } catch {
      return 'purple';
    }
  });

  const setLoginTheme = (theme: LoginTheme) => {
    setLoginThemeState(theme);
    setThemeEngineConfig(prev => {
      const updated = { ...prev, authThemeId: theme, lastModified: new Date().toISOString() };
      saveThemeEngineConfig(updated, `Login Theme switched to ${theme}`);
      return updated;
    });
  };

  const applyThemeEngineConfig = (newConfig: ThemeEngineConfig, label?: string) => {
    const validated = validateThemeConfig(newConfig);
    setThemeEngineConfig(validated);
    setLoginThemeState(validated.authThemeId);
    saveThemeEngineConfig(validated, label);
    setThemeHistory(loadThemeHistory());
    applyThemeTokensToDOM(validated, !isLoggedIn);
    addAuditLog('THEME_ENGINE_APPLIED', `Applied Theme Config: Auth=${validated.authThemeId}, App=${validated.appThemeId}, Motion=${validated.appMotionId}`);
  };

  const rollbackThemeEngineConfig = (): boolean => {
    const history = loadThemeHistory();
    if (history.length <= 1) return false;
    // Current is index 0, previous is index 1
    const previousSnapshot = history[1];
    if (!previousSnapshot || !previousSnapshot.config) return false;
    
    const validated = validateThemeConfig(previousSnapshot.config);
    setThemeEngineConfig(validated);
    setLoginThemeState(validated.authThemeId);
    saveThemeEngineConfig(validated, `Rollback to ${previousSnapshot.label}`);
    setThemeHistory(loadThemeHistory());
    applyThemeTokensToDOM(validated, !isLoggedIn);
    addAuditLog('THEME_ENGINE_ROLLBACK', `Rolled back theme configuration to snapshot: ${previousSnapshot.label}`);
    return true;
  };

  const resetThemeEngineDefaults = () => {
    applyThemeEngineConfig(DEFAULT_THEME_ENGINE_CONFIG, 'Reset to Factory Defaults');
  };

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('m2_isDarkMode');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('m2_isLoggedIn');
      // Default to true if not explicitly set to false, preventing unexpected auto-logout on refresh
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [currentRole, setCurrentRoleState] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem('m2_currentRole');
      return (saved as UserRole) || 'guest';
    } catch {
      return 'guest';
    }
  });

  const [activePortal, setActivePortalState] = useState<PortalType>(() => {
    try {
      const saved = localStorage.getItem('m2_activePortal');
      if (saved === 'user' || saved === 'reception' || saved === 'manager' || saved === 'super_admin') {
        return saved;
      }
      const role = localStorage.getItem('m2_currentRole');
      if (role === 'admin') return 'super_admin';
      if (role === 'manager') return 'manager';
      if (role === 'reception') return 'reception';
      return 'user';
    } catch {
      return 'user';
    }
  });

  const setCurrentRole = (role: UserRole) => {
    setCurrentRoleState(role);
    if (role === 'admin') setActivePortalState('super_admin');
    else if (role === 'manager') setActivePortalState('manager');
    else if (role === 'reception') setActivePortalState('reception');
    else setActivePortalState('user');
  };

  const setActivePortal = (portal: PortalType) => {
    setActivePortalState(portal);
    if (portal === 'super_admin') setCurrentRoleState('admin');
    else if (portal === 'manager') setCurrentRoleState('manager');
    else if (portal === 'reception') setCurrentRoleState('reception');
    else setCurrentRoleState('guest');
  };

  const loginToPortal = (portal: PortalType) => {
    setActivePortal(portal);
    if (portal === 'user') {
      // Guest users enter immediately without registering and pick a registered
      // hotel when starting any booking, order, or hotel activity.
      setSelectedBranch('All Branches');
    }
    setIsLoggedIn(true);
  };

  const [pendingDestination, setPendingDestinationState] = useState<PendingDestination | null>(() => {
    try {
      const raw = sessionStorage.getItem('m2_pendingDestination');
      return raw ? (JSON.parse(raw) as PendingDestination) : null;
    } catch {
      return null;
    }
  });

  const setPendingDestination = (dest: PendingDestination | null) => {
    setPendingDestinationState(dest);
    try {
      if (dest) sessionStorage.setItem('m2_pendingDestination', JSON.stringify(dest));
      else sessionStorage.removeItem('m2_pendingDestination');
    } catch {
      // ignore storage errors
    }
  };

  const [pendingServiceFilter, setPendingServiceFilter] = useState<string | null>(null);

  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('NGN');
  const [selectedBranch, setSelectedBranch] = useState<string>(() => {
    try {
      return localStorage.getItem('m2_selectedBranch') || 'All Branches';
    } catch {
      return 'All Branches';
    }
  });

  // User Profile
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'guest-1',
    name: 'Alexander Hayes',
    email: 'alexander.hayes@m2hotels.com',
    role: 'guest',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    phone: '+234 802 999 1100',
    whatsapp: '+234 802 999 1100',
    walletBalance: 3500000,
    roomNumber: '101',
    branch: 'M2 Grand Victoria (Lagos Island)',
    loyaltyTier: 'Platinum VIP',
    loyaltyPoints: 12500,
    nin: '98765432109',
    bvn: '22345678901',
    bankName: 'Zenith Bank PLC',
    accountNumber: '1015689402',
    accountName: 'Alexander Hayes',
    twoFactorEnabled: true,
    twoFactorMethod: 'sms',
    nationalId: 'NIN-992837110',
    passportNumber: 'NIG-A98471203',
    homeAddress: 'Plot 18, Victoria Garden City, Lekki, Lagos',
    country: 'Nigeria',
    dietaryPreference: 'Fresh tropical fruits, grilled salmon, smokey jollof',
    roomPreference: 'High floor, ocean view, king bed, extra down pillows',
    nextOfKinName: 'Victoria Hayes',
    nextOfKinPhone: '+234 803 555 4433',
    nextOfKinAddress: 'Plot 18, Victoria Garden City, Lekki, Lagos',
    nextOfKinStatus: 'Spouse / Co-Director',
    memberSince: 'January 2024',
    totalStays: 24
  });

  // Domain Collections (auto-persisted in localStorage)
  const [branches, setBranches] = useState<HotelBranch[]>(() => loadStoredArray('m2_branches_v1', INITIAL_BRANCHES));
  const [rooms, setRooms] = useState<Room[]>(() => {
    const storedBranches = loadStoredArray('m2_branches_v1', INITIAL_BRANCHES);
    const storedRooms = loadStoredArray('m2_rooms_v1', INITIAL_ROOMS);
    return ensureTenImagesPerRoom(
      seedTwentyRoomsPerHotel(storedBranches, storedRooms),
      storedBranches
    );
  });
  const [staff, setStaff] = useState<StaffMember[]>(() => loadStoredArray('m2_staff_v1', INITIAL_STAFF));
  const [loginCodes, setLoginCodes] = useState<ReceptionLoginCode[]>(() => loadStoredArray('m2_login_codes_v1', INITIAL_LOGIN_CODES));
  const [hotelAccounts, setHotelAccounts] = useState<HotelAccountDetail[]>(() => loadStoredArray('m2_hotel_accounts_v1', INITIAL_HOTEL_ACCOUNTS));
  const [exportModules, setExportModules] = useState<ExportModule[]>(INITIAL_EXPORT_MODULES);
  const [liveModules, setLiveModules] = useState<LiveModuleConfig[]>(() => {
    const stored = loadStoredArray<LiveModuleConfig>('m2_live_modules_v1', INITIAL_LIVE_MODULES);
    const byId = new Map(stored.map(m => [m.id, m]));
    const merged = INITIAL_LIVE_MODULES.map(def => byId.get(def.id) || def);
    const customs = stored.filter(m => m.isCustom && !INITIAL_LIVE_MODULES.some(def => def.id === m.id));
    return [...merged, ...customs];
  });
  const [moduleAuditLogs, setModuleAuditLogs] = useState<LiveModuleAuditEntry[]>(() =>
    loadStoredArray<LiveModuleAuditEntry>('m2_module_audit_logs_v1', [])
  );
  const [bookings, setBookings] = useState<Booking[]>(() => loadStoredArray('m2_bookings_v1', INITIAL_BOOKINGS));
  const [payments, setPayments] = useState<Payment[]>(() => loadStoredArray('m2_payments_v1', INITIAL_PAYMENTS));
  const [invoices, setInvoices] = useState<Invoice[]>(() => loadStoredArray('m2_invoices_v1', INITIAL_INVOICES));
  const [orders, setOrders] = useState<Order[]>(() => loadStoredArray('m2_orders_v1', []));
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadStoredArray('m2_chat_messages_v1', INITIAL_MESSAGES));
  const [typingStatus, setTypingStatus] = useState<{ [channelKey: string]: TypingStatusInfo | undefined }>({});
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadStoredArray('m2_notifications_v1', INITIAL_NOTIFICATIONS));
  const {
    authReady,
    firebaseUser,
    userProfile,
    isCloudAdmin,
    createCloudAuditLog,
    syncManagerAccountToCloud,
    syncReceptionAccountToCloud,
    syncHotelWorkspaceToCloud,
    deleteHotelFromCloud,
    syncHotelRoomToCloud,
    syncHotelServiceToCloud,
    syncHotelScheduleToCloud,
    syncHotelRecordToCloud
  } = useFirebase();

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => loadStoredArray('m2_audit_logs_v1', INITIAL_AUDIT_LOGS));
  const [managerAccounts, setManagerAccounts] = useState<ManagerAccount[]>(() => loadStoredArray('m2_manager_accounts_v1', []));
  const [managerAuditLogs, setManagerAuditLogs] = useState<ManagerAccountAuditEntry[]>(() => loadStoredArray('m2_manager_audit_logs_v1', []));
  const [receptionAccounts, setReceptionAccounts] = useState<ReceptionAccount[]>(() => loadStoredArray('m2_reception_accounts_v1', []));
  const [receptionAuditLogs, setReceptionAuditLogs] = useState<ReceptionAccountAuditEntry[]>(() => loadStoredArray('m2_reception_audit_logs_v1', []));
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendanceRecord[]>(() => loadStoredArray('m2_staff_attendance_v1', []));
  const [staffRosters, setStaffRosters] = useState<StaffRosterEntry[]>(() => {
    const stored = loadStoredArray<StaffRosterEntry>('m2_staff_rosters_v1', []);
    if (stored.length > 0) return stored;
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const shiftSets: Array<{ label: string; start: string; end: string; days: StaffRosterEntry['workingDays'] }> = [
      { label: 'Morning Shift', start: '07:00', end: '15:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      { label: 'Afternoon Shift', start: '14:00', end: '22:00', days: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'] },
      { label: 'Full Day Shift', start: '08:00', end: '17:00', days: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }
    ];
    return INITIAL_STAFF.slice(0, 10).map((s, idx) => {
      const sh = shiftSets[idx % shiftSets.length];
      return {
        id: `ros-seed-${s.id}`,
        branch: s.branch,
        staffId: s.id,
        staffName: s.name,
        phone: s.phone,
        category: s.category,
        role: s.role,
        shiftLabel: sh.label,
        startTime: sh.start,
        endTime: sh.end,
        workingDays: sh.days,
        notes: 'Standard weekly operational roster',
        status: 'published' as const,
        postedAt: nowStamp,
        postedBy: 'Hotel Manager',
        updatedAt: nowStamp
      };
    });
  });
  const [authenticatedManager, setAuthenticatedManager] = useState<ManagerAuthSession | null>(() => {
    try {
      const raw = sessionStorage.getItem('m2_auth_manager_session');
      return raw ? (JSON.parse(raw) as ManagerAuthSession) : null;
    } catch {
      return null;
    }
  });
  const [authenticatedReception, setAuthenticatedReception] = useState<ReceptionAuthSession | null>(() => {
    try {
      const raw = sessionStorage.getItem('m2_auth_reception_session');
      return raw ? (JSON.parse(raw) as ReceptionAuthSession) : null;
    } catch {
      return null;
    }
  });
  const [roomServices, setRoomServices] = useState<RoomServiceItem[]>(() =>
    loadStoredArray('m2_room_services_v2', INITIAL_SERVICES)
  );
  const [schedules, setSchedules] = useState<HotelActivitySchedule[]>(() =>
    loadStoredArray('m2_hotel_schedules_v1', INITIAL_HOTEL_SCHEDULES)
  );
  const [restorePoints, setRestorePoints] = useState<RestorePoint[]>([
    {
      id: 'snap-001',
      name: 'Production Genesis Stable v4.2',
      timestamp: '2026-08-25 00:00',
      size: '142.8 MB',
      createdBy: 'System Engine (Auto-Snapshot)'
    },
    {
      id: 'snap-002',
      name: 'Pre-Audit Multi-Branch Checkpoint',
      timestamp: '2026-08-26 12:30',
      size: '156.4 MB',
      createdBy: 'Chief IT Engineer'
    }
  ]);

  const [categories, setCategories] = useState<string[]>(() =>
    loadStoredArray('m2_categories_v1', [
      'Standard Room',
      'Deluxe Room',
      'Executive Room',
      'Executive Suite',
      'Presidential Suite',
      'Royal Room',
      'VIP Penthouse',
      'Banquet Hall',
      'Conference Hall',
      'Dining Room',
      'Family Suite'
    ])
  );

  const [uploadHistory, setUploadHistory] = useState<UploadHistoryItem[]>([
    {
      id: 'upl-1',
      timestamp: '2026-08-26 09:15',
      uploadedBy: 'Chioma Adebayo',
      role: 'reception',
      roomCategory: 'Executive Suite',
      roomType: 'Luxury Royal Ocean Suite',
      imageCount: 4,
      status: 'Approved',
      branch: 'M2 Grand Victoria (Lagos Island)'
    },
    {
      id: 'upl-2',
      timestamp: '2026-08-26 10:00',
      uploadedBy: 'Super Admin',
      role: 'admin',
      roomCategory: 'Banquet Hall',
      roomType: 'Grand Crystal Banquet Hall',
      imageCount: 2,
      status: 'Approved',
      branch: 'M2 Grand Victoria (Lagos Island)'
    }
  ]);

  // Guest Cart Drawer State
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // System UI states (auto-open navigation sidebar on large screens >= 1024px)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    setIsSidebarCollapsed(!mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsSidebarCollapsed(!e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('Live Synced');
  const [showSyncModal, setShowSyncModal] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [showQRScanner, setShowQRScanner] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportData, setExportData] = useState<{ title: string; type: string; payload: any } | null>(null);

  // Currency Converter helper
  const formatCurrency = (amountInNgn: number): string => {
    const config = CURRENCY_RATES[selectedCurrency] || CURRENCY_RATES.NGN;
    const converted = amountInNgn * config.rate;
    if (selectedCurrency === 'NGN') {
      return `₦${Math.round(converted).toLocaleString()}`;
    }
    return `${config.symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const convertCurrency = (amountInNgn: number) => {
    const config = CURRENCY_RATES[selectedCurrency] || CURRENCY_RATES.NGN;
    const value = amountInNgn * config.rate;
    const formatted = formatCurrency(amountInNgn);
    return { value, formatted, symbol: config.symbol };
  };

  const activeBranches = branches.filter(b => b.status === 'active');

  const lockedHotelBranch = resolveScopedHotelBranch({
    activePortal,
    selectedBranch,
    authenticatedManagerBranch: authenticatedManager?.branch,
    authenticatedReceptionBranch: authenticatedReception?.branch,
    currentUserBranch: currentUser.branch,
    branches
  });

  const isHotelOperator = (): boolean =>
    activePortal === 'manager' ||
    activePortal === 'reception' ||
    currentRole === 'manager' ||
    currentRole === 'reception';

  const enforceWriteBranch = (requestedBranch?: string): string => {
    if (activePortal === 'manager' || activePortal === 'reception') {
      return lockedHotelBranch || branches[0]?.name || 'M2 Grand Victoria (Lagos Island)';
    }
    if (requestedBranch && requestedBranch !== 'All Branches') return requestedBranch;
    if (selectedBranch && selectedBranch !== 'All Branches') return selectedBranch;
    return branches[0]?.name || 'M2 Grand Victoria (Lagos Island)';
  };

  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed(prev => !prev);
  };

  const toggleOfflineMode = () => {
    const nextState = !isOfflineMode;
    setIsOfflineMode(nextState);
    const newNotif: NotificationItem = {
      id: getUniqueId('notif'),
      title: nextState ? 'Offline Buffer Activated' : 'Live Cloud Sync Restored',
      message: nextState 
        ? 'Operating in local offline cache. Changes are buffered in real-time memory.' 
        : 'Reconnected to M2 Central Multi-Branch Cloud. All rooms & ledgers synced.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      type: 'system',
      branch: selectedBranch
    };
    setNotifications(old => [newNotif, ...old]);
  };

  // Keep latest auth/branch refs for the silent background Offline-First Engine
  const offlineRuntimeRef = useRef({
    isOfflineMode,
    authReady,
    firebaseUser,
    userProfile,
    isCloudAdmin,
    branches,
    syncHotelRoomToCloud,
    syncHotelServiceToCloud,
    syncHotelScheduleToCloud,
    syncHotelRecordToCloud,
    syncHotelWorkspaceToCloud
  });
  offlineRuntimeRef.current = {
    isOfflineMode,
    authReady,
    firebaseUser,
    userProfile,
    isCloudAdmin,
    branches,
    syncHotelRoomToCloud,
    syncHotelServiceToCloud,
    syncHotelScheduleToCloud,
    syncHotelRecordToCloud,
    syncHotelWorkspaceToCloud
  };

  // Register silent background Offline-First Engine (no polling, event-driven recovery)
  useEffect(() => {
    offlineEngine.configure({
      isOnline: () => {
        const netOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
        return netOnline && !offlineRuntimeRef.current.isOfflineMode;
      },
      canExecute: (op: OfflineQueuedOperation) => {
        const rt = offlineRuntimeRef.current;
        if (!rt.authReady || !rt.firebaseUser?.emailVerified) return false;
        if (op.opType === 'workspace_upsert') {
          return rt.isCloudAdmin;
        }
        if (op.opType === 'record_create') {
          return true;
        }
        if (rt.isCloudAdmin) return true;
        return Boolean(
          rt.userProfile?.branch &&
            getHotelId(rt.userProfile.branch, rt.branches) === op.hotelId &&
            (rt.userProfile.role === 'manager' || rt.userProfile.role === 'reception')
        );
      },
      execute: async (op: OfflineQueuedOperation) => {
        const rt = offlineRuntimeRef.current;
        const p = op.payload as Record<string, unknown>;
        switch (op.opType) {
          case 'room_upsert': {
            const room = p.room as Room | undefined;
            const branchName = String(p.branchName || room?.branch || '');
            if (!room || !branchName) return 'parked_permanent';
            const ok = await rt.syncHotelRoomToCloud(branchName, room, rt.branches, op.baseUpdatedAt);
            return ok ? 'synced' : 'retry';
          }
          case 'service_upsert': {
            const item = p.item as RoomServiceItem | undefined;
            const branchName = String(p.branchName || item?.branch || '');
            if (!item || !branchName) return 'parked_permanent';
            const ok = await rt.syncHotelServiceToCloud(branchName, item, rt.branches, op.baseUpdatedAt);
            return ok ? 'synced' : 'retry';
          }
          case 'schedule_upsert': {
            const schedule = p.schedule as HotelActivitySchedule | undefined;
            const branchName = String(p.branchName || schedule?.branch || '');
            if (!schedule || !branchName) return 'parked_permanent';
            const ok = await rt.syncHotelScheduleToCloud(branchName, schedule, rt.branches, op.baseUpdatedAt);
            return ok ? 'synced' : 'retry';
          }
          case 'workspace_upsert': {
            const branch = p.branch as HotelBranch | undefined;
            if (!branch) return 'parked_permanent';
            const ok = await rt.syncHotelWorkspaceToCloud(branch, op.baseUpdatedAt);
            return ok ? 'synced' : 'retry';
          }
          case 'record_create': {
            const ok = await rt.syncHotelRecordToCloud({
              branchName: String(p.branchName || ''),
              recordId: String(p.recordId || op.entityId),
              recordType: (p.recordType as 'booking' | 'order' | 'payment' | 'staff_log') || 'order',
              title: String(p.title || 'Hotel Record'),
              summary: typeof p.summary === 'string' ? p.summary : undefined,
              amount: typeof p.amount === 'number' ? p.amount : undefined,
              status: (p.status as 'pending' | 'active' | 'completed' | 'cancelled') || 'pending',
              branches: rt.branches
            });
            return ok ? 'synced' : 'retry';
          }
          default:
            return 'parked_permanent';
        }
      },
      onServerAck: (_op, ackTimestamp) => {
        setLastSyncTime(new Date(ackTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    });

    return () => {
      offlineEngine.teardown();
    };
  }, []);

  // Automatically resume queued operations once auth session or online toggle restores
  useEffect(() => {
    if (!isOfflineMode && authReady && firebaseUser?.emailVerified) {
      void offlineEngine.resumeAuthParkedOperations();
    }
  }, [isOfflineMode, authReady, firebaseUser?.uid, firebaseUser?.emailVerified, isCloudAdmin, userProfile?.role, userProfile?.branch]);

  // Silent debounced IndexedDB snapshot mirror (avoids localStorage quota pressure & never blocks UI)
  useEffect(() => {
    const timer = setTimeout(() => {
      void offlineEngine.saveSnapshot('core_state_v1', {
        branchesCount: branches.length,
        rooms,
        roomServices,
        schedules,
        bookings,
        orders,
        payments,
        updatedAt: Date.now()
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [branches, rooms, roomServices, schedules, bookings, orders, payments]);

  // Update user credentials strictly to match each of the 4 official roles
  useEffect(() => {
    if (currentRole === 'guest') {
      setCurrentUser({
        id: 'guest-1',
        name: 'Alexander Hayes',
        email: 'alexander.hayes@m2hotels.com',
        role: 'guest',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        phone: '+234 802 999 1100',
        whatsapp: '+234 802 999 1100',
        walletBalance: 3500000,
        roomNumber: '101',
        branch: selectedBranch !== 'All Branches' ? selectedBranch : '',
        twoFactorEnabled: true
      });
    } else if (currentRole === 'reception') {
      if (authenticatedReception) {
        setCurrentUser({
          id: authenticatedReception.uid,
          name: authenticatedReception.fullName,
          email: authenticatedReception.email || `${authenticatedReception.uid.toLowerCase()}@m2hotels.com`,
          role: 'reception',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
          phone: authenticatedReception.phone,
          branch: authenticatedReception.branch,
          twoFactorEnabled: true
        });
      } else {
        setCurrentUser({
          id: 'reception-1',
          name: 'Chioma Adebayo',
          email: 'chioma.adebayo@m2hotels.com',
          role: 'reception',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
          phone: '+234 803 111 2233',
          branch: selectedBranch !== 'All Branches' ? selectedBranch : 'M2 Grand Victoria (Lagos Island)',
          twoFactorEnabled: true
        });
      }
    } else if (currentRole === 'manager') {
      if (authenticatedManager) {
        setCurrentUser({
          id: authenticatedManager.uid,
          name: authenticatedManager.fullName,
          email: authenticatedManager.email || `${authenticatedManager.uid.toLowerCase()}@m2hotels.com`,
          role: 'manager',
          avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
          phone: authenticatedManager.phone,
          branch: authenticatedManager.branch,
          twoFactorEnabled: true
        });
      } else {
        setCurrentUser({
          id: 'manager-preview',
          name: 'M2 Branch Manager',
          email: 'manager@m2hotels.com',
          role: 'manager',
          avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
          phone: '+234 809 000 1122',
          branch: selectedBranch !== 'All Branches' ? selectedBranch : 'M2 Grand Victoria (Lagos Island)',
          twoFactorEnabled: true
        });
      }
    } else {
      setCurrentUser({
        id: 'admin-1',
        name: 'M2 Super Admin (Global)',
        email: 'superadmin@m2hotels.com',
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        phone: '+234 800 M2HOTELS',
        branch: 'All Branches',
        twoFactorEnabled: true,
        twoFactorMethod: 'authenticator',
        nin: '99887766554',
        bvn: '22114433889',
        bankName: 'Zenith Bank Corporate',
        accountNumber: '1015689402',
        accountName: 'M2 SUPER ADMIN VAULT'
      });
    }
  }, [currentRole, authenticatedManager, authenticatedReception]);

  // Persist session variables in localStorage to prevent auto-quits
  useEffect(() => {
    try {
      localStorage.setItem('m2_isLoggedIn', String(isLoggedIn));
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    try {
      localStorage.setItem('m2_currentRole', currentRole);
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [currentRole]);

  useEffect(() => {
    try {
      localStorage.setItem('m2_activePortal', activePortal);
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [activePortal]);

  useEffect(() => {
    try {
      localStorage.setItem('m2_selectedBranch', selectedBranch);
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [selectedBranch]);

  // Persist operational domain records so changes survive page refreshes
  useEffect(() => { saveStoredValue('m2_rooms_v1', rooms); }, [rooms]);
  useEffect(() => { saveStoredValue('m2_branches_v1', branches); }, [branches]);
  useEffect(() => { saveStoredValue('m2_staff_v1', staff); }, [staff]);
  useEffect(() => { saveStoredValue('m2_login_codes_v1', loginCodes); }, [loginCodes]);
  useEffect(() => { saveStoredValue('m2_hotel_accounts_v1', hotelAccounts); }, [hotelAccounts]);
  useEffect(() => { saveStoredValue('m2_bookings_v1', bookings); }, [bookings]);
  useEffect(() => { saveStoredValue('m2_payments_v1', payments); }, [payments]);
  useEffect(() => { saveStoredValue('m2_invoices_v1', invoices); }, [invoices]);
  useEffect(() => { saveStoredValue('m2_orders_v1', orders); }, [orders]);
  useEffect(() => { saveStoredValue('m2_chat_messages_v1', chatMessages.slice(-200)); }, [chatMessages]);
  useEffect(() => { saveStoredValue('m2_notifications_v1', notifications.slice(0, 100)); }, [notifications]);
  useEffect(() => { saveStoredValue('m2_audit_logs_v1', auditLogs.slice(0, 200)); }, [auditLogs]);
  useEffect(() => { saveStoredValue('m2_manager_accounts_v1', managerAccounts); }, [managerAccounts]);
  useEffect(() => { saveStoredValue('m2_manager_audit_logs_v1', managerAuditLogs.slice(0, 300)); }, [managerAuditLogs]);
  useEffect(() => { saveStoredValue('m2_reception_accounts_v1', receptionAccounts); }, [receptionAccounts]);
  useEffect(() => { saveStoredValue('m2_reception_audit_logs_v1', receptionAuditLogs.slice(0, 300)); }, [receptionAuditLogs]);
  useEffect(() => { saveStoredValue('m2_staff_attendance_v1', staffAttendance.slice(0, 300)); }, [staffAttendance]);
  useEffect(() => { saveStoredValue('m2_staff_rosters_v1', staffRosters.slice(0, 300)); }, [staffRosters]);
  useEffect(() => { saveStoredValue('m2_categories_v1', categories); }, [categories]);
  useEffect(() => { saveStoredValue('m2_room_services_v2', roomServices); }, [roomServices]);
  useEffect(() => { saveStoredValue('m2_hotel_schedules_v1', schedules); }, [schedules]);
  useEffect(() => { saveStoredValue('m2_live_modules_v1', liveModules); }, [liveModules]);
  useEffect(() => { saveStoredValue('m2_module_audit_logs_v1', moduleAuditLogs.slice(0, 300)); }, [moduleAuditLogs]);
  // Maintain an isolated localStorage database partition per registered hotel
  useEffect(() => {
    branches.forEach((branch, idx) => {
      persistHotelPartition(branch, {
        rooms,
        services: roomServices,
        schedules,
        bookings,
        orders,
        payments,
        staff,
        gallery: buildSampleGalleryImagesForHotel(branch.name, idx)
      });
    });
  }, [branches, rooms, roomServices, schedules, bookings, orders, payments, staff]);
  useEffect(() => {
    try {
      if (authenticatedManager) {
        sessionStorage.setItem('m2_auth_manager_session', JSON.stringify(authenticatedManager));
      } else {
        sessionStorage.removeItem('m2_auth_manager_session');
      }
    } catch {
      // ignore storage errors
    }
  }, [authenticatedManager]);
  useEffect(() => {
    try {
      if (authenticatedReception) {
        sessionStorage.setItem('m2_auth_reception_session', JSON.stringify(authenticatedReception));
      } else {
        sessionStorage.removeItem('m2_auth_reception_session');
      }
    } catch {
      // ignore storage errors
    }
  }, [authenticatedReception]);
  useEffect(() => {
    if (!isLoggedIn && authenticatedManager) {
      setAuthenticatedManager(null);
    }
    if (!isLoggedIn && authenticatedReception) {
      setAuthenticatedReception(null);
    }
  }, [isLoggedIn, authenticatedManager, authenticatedReception]);

  // Real-Time Cross-Terminal Message Synchronization Bus (BroadcastChannel + LocalStorage)
  useEffect(() => {
    const unsubscribe = realTimeSync.subscribe((payload) => {
      if (!payload) return;

      switch (payload.type) {
        case 'MSG_SEND': {
          const incomingMsg: ChatMessage = payload.data;
          if (!incomingMsg || !incomingMsg.id) break;

          setChatMessages((prev) => {
            if (prev.some((m) => m.id === incomingMsg.id)) {
              return prev;
            }
            return [...prev, incomingMsg];
          });

          // Verify if this terminal/role is the designated audience
          const isTargeted =
            incomingMsg.recipientId === currentUser.id ||
            incomingMsg.recipientRole === currentRole ||
            incomingMsg.channel === 'broadcast' ||
            (currentRole === 'reception' && incomingMsg.recipientRole === 'reception') ||
            (currentRole === 'admin' && (incomingMsg.recipientRole === 'admin' || incomingMsg.channel === 'admin' || incomingMsg.channel === 'broadcast'));

          if (isTargeted) {
            chatAudio.playReceived();

            // Acknowledge read status back across channels
            setTimeout(() => {
              realTimeSync.broadcastStatusUpdate(incomingMsg.id, 'read', true);
              setChatMessages((prev) =>
                prev.map((m) => (m.id === incomingMsg.id ? { ...m, status: 'read', read: true } : m))
              );
            }, 300);

            // Instant push notification badge
            const notif: NotificationItem = {
              id: getUniqueId('notif'),
              title: `Live Message: ${incomingMsg.senderName}`,
              message: incomingMsg.text || incomingMsg.content || 'Transmitted an attachment',
              timestamp: 'Just now',
              type: 'system',
              read: false,
              branch: incomingMsg.branch
            };
            setNotifications((prev) => [notif, ...prev]);
          }
          break;
        }

        case 'MSG_STATUS_UPDATE': {
          const { messageId, status, read } = payload.data;
          setChatMessages((prev) =>
            prev.map((m) => (m.id === messageId ? { ...m, status, read: read ?? m.read } : m))
          );
          if (status === 'read') {
            chatAudio.playReadReceipt();
          }
          break;
        }

        case 'MSG_DELETE': {
          const { messageId, forEveryone } = payload.data;
          if (forEveryone) {
            setChatMessages((prev) =>
              prev.map((m) =>
                m.id === messageId
                  ? { ...m, isDeletedForEveryone: true, content: 'This message was deleted', text: 'This message was deleted' }
                  : m
              )
            );
          }
          break;
        }

        case 'MSG_REACTION': {
          const { messageId, emoji } = payload.data;
          setChatMessages((prev) =>
            prev.map((m) => {
              if (m.id !== messageId) return m;
              const reactions = { ...(m.reactions || {}) };
              reactions[emoji] = (reactions[emoji] || 0) + 1;
              return { ...m, reactions };
            })
          );
          break;
        }

        case 'TYPING_START': {
          const { channelKey, senderName, senderRole, avatar, channel } = payload.data;
          setTypingStatus((prev) => ({
            ...prev,
            [channelKey]: {
              isTyping: true,
              senderName,
              senderRole,
              avatar,
              channel
            }
          }));
          break;
        }

        case 'TYPING_STOP': {
          const { channelKey } = payload.data;
          setTypingStatus((prev) => ({
            ...prev,
            [channelKey]: undefined
          }));
          break;
        }

        default:
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser.id, currentRole, selectedBranch]);

  useEffect(() => {
    try {
      localStorage.setItem('m2_isDarkMode', String(isDarkMode));
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('m2_loginTheme', loginTheme);
    } catch (e) {
      console.warn('Storage sync failed', e);
    }
  }, [loginTheme]);

  // Apply Theme Engine Tokens to DOM on changes (including dark/light & role switches)
  useEffect(() => {
    applyThemeTokensToDOM(themeEngineConfig, !isLoggedIn);
  }, [themeEngineConfig, isLoggedIn, isDarkMode, currentRole, activePortal]);

  const updateCurrentUser = (userData: Partial<User>) => {
    setCurrentUser(prev => ({ ...prev, ...userData }));
    addAuditLog('USER_PROFILE_UPDATED', `Updated profile credentials for ${currentUser.name}`);
  };

  const addAuditLog = (action: string, details: string, branchName?: string) => {
    const newLog: AuditLog = {
      id: getUniqueId('log'),
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user: currentUser.name,
      role: currentRole,
      action,
      details,
      ipAddress: '197.210.65.12',
      branch: branchName || currentUser.branch || selectedBranch
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // Real-time live check-in and check-out sync
  const liveCheckInRoom = (roomId: string, guestName?: string, bookingId?: string) => {
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const resolvedGuest = guestName || currentUser.name || 'Walk-in Guest';

    setRooms(prev => prev.map(r => {
      if (r.id === roomId || r.number === roomId) {
        return {
          ...r,
          status: 'occupied',
          checkInStatus: 'checked_in',
          lastCheckInOutTime: nowTime,
          currentGuestName: resolvedGuest,
          currentBookingId: bookingId || `BK-LIVE-${Date.now()}`,
          isPaid: true
        };
      }
      return r;
    }));

    // Update matching booking status
    if (bookingId) {
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'checked_in', paymentStatus: 'paid' } : b));
    }

    const room = rooms.find(r => r.id === roomId || r.number === roomId);
    const roomNum = room ? room.number : roomId;
    const roomBranch = room ? room.branch : selectedBranch;

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Live Check-In Confirmed',
      message: `${resolvedGuest} checked into Room ${roomNum} at ${roomBranch}. Real-time indicators updated.`,
      timestamp: 'Just now',
      type: 'booking',
      read: false,
      branch: roomBranch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog('LIVE_ROOM_CHECK_IN', `Checked in ${resolvedGuest} to Room ${roomNum}`, roomBranch);
  };

  const liveCheckOutRoom = (roomId: string) => {
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);

    let targetRoom: Room | undefined;
    setRooms(prev => prev.map(r => {
      if (r.id === roomId || r.number === roomId) {
        targetRoom = r;
        return {
          ...r,
          status: 'cleaning',
          checkInStatus: 'checked_out',
          lastCheckInOutTime: nowTime,
          currentGuestName: undefined,
          currentBookingId: undefined,
          isPaid: false
        };
      }
      return r;
    }));

    if (targetRoom && targetRoom.currentBookingId) {
      setBookings(prev => prev.map(b => b.id === targetRoom?.currentBookingId ? { ...b, status: 'checked_out' } : b));
    }

    const roomNum = targetRoom ? targetRoom.number : roomId;
    const roomBranch = targetRoom ? targetRoom.branch : selectedBranch;

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Live Check-Out Completed',
      message: `Room ${roomNum} at ${roomBranch} checked out. Marked for Housekeeping / Sanitization.`,
      timestamp: 'Just now',
      type: 'booking',
      read: false,
      branch: roomBranch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog('LIVE_ROOM_CHECK_OUT', `Checked out Room ${roomNum}`, roomBranch);
  };

  const toggleRoomStatus = (roomId: string, newStatus: Room['status']) => {
    setRooms(prev => prev.map(r => {
      if (r.id === roomId || r.number === roomId) {
        return {
          ...r,
          status: newStatus,
          checkInStatus: newStatus === 'occupied' ? 'checked_in' : newStatus === 'available' ? 'none' : r.checkInStatus,
          lastCheckInOutTime: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
      }
      return r;
    }));
    addAuditLog('ROOM_STATUS_TOGGLE', `Updated room ${roomId} status to ${newStatus}`);
  };

  const updateRoomPriceAndCategory = (roomId: string, price: number, category: string, branch?: string) => {
    if (!isHotelOperator()) return;
    const safePrice = Math.max(0, Number.isFinite(Number(price)) ? Number(price) : 0);
    setRooms(prev => prev.map(r => {
      if (r.id === roomId && isSameHotel(r.branch, lockedHotelBranch)) {
        return {
          ...r,
          pricePerNight: safePrice,
          category,
          branch: lockedHotelBranch || branch || r.branch,
          lastUpdated: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
      }
      return r;
    }));
    addAuditLog('ROOM_PRICE_CATEGORY_UPDATED', `Updated Room ${roomId}: ₦${safePrice.toLocaleString()} (${category})`, lockedHotelBranch);
  };

  const updateRoomDetails = (roomId: string, updates: Partial<Omit<Room, 'id' | 'branch'>>) => {
    if (!isHotelOperator()) return;
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const actorLabel = activePortal === 'reception' || currentRole === 'reception' ? 'Reception' : 'Manager';
    let updatedRoomSnapshot: Room | null = null;
    setRooms(prev =>
      prev.map(r => {
        if (r.id === roomId && isSameHotel(r.branch, lockedHotelBranch)) {
          const nextImages = updates.images && updates.images.length > 0 ? updates.images : r.images;
          const nextCover =
            updates.coverImage !== undefined
              ? updates.coverImage || nextImages[0] || ''
              : nextImages.includes(r.coverImage || '')
              ? r.coverImage
              : nextImages[0] || '';
          updatedRoomSnapshot = {
            ...r,
            ...updates,
            images: nextImages,
            coverImage: nextCover,
            lastUpdated: timestampStr
          };
          return updatedRoomSnapshot;
        }
        return r;
      })
    );
    if (updatedRoomSnapshot) {
      const snap = updatedRoomSnapshot as Room;
      addAuditLog(
        'ROOM_DETAILS_UPDATED',
        `${actorLabel} updated Room ${snap.number} (${snap.type}) — ₦${snap.pricePerNight.toLocaleString()}/night`,
        snap.branch
      );
      setNotifications(prev => [
        {
          id: getUniqueId('notif'),
          title: 'Room Gallery Updated',
          message: `${actorLabel} updated Room #${snap.number} (${snap.type}) to ₦${snap.pricePerNight.toLocaleString()}/night.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
          type: 'system',
          branch: snap.branch
        },
        ...prev
      ]);
      void offlineEngine.enqueue({
        opType: 'room_upsert',
        hotelId: getHotelId(snap.branch, branches),
        entityId: snap.id,
        payload: { branchName: snap.branch, room: snap },
        actorRole: currentRole,
        actorId: currentUser.id
      });
    }
  };

  const addRoom = (roomData: Omit<Room, 'id'>) => {
    if (!isHotelOperator()) return;
    const targetBranch = enforceWriteBranch(roomData.branch);
    const newRoom: Room = {
      ...roomData,
      branch: targetBranch,
      id: getUniqueId('room'),
      checkInStatus: 'none',
      lastUpdated: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setRooms(prev => [newRoom, ...prev]);
    addAuditLog('ROOM_CREATED', `Added new Room ${roomData.number} (${roomData.type}) to ${targetBranch}`, targetBranch);
    void offlineEngine.enqueue({
      opType: 'room_upsert',
      hotelId: getHotelId(targetBranch, branches),
      entityId: newRoom.id,
      payload: { branchName: targetBranch, room: newRoom },
      actorRole: currentRole,
      actorId: currentUser.id
    });
  };

  const deleteRoom = (id: string) => {
    if (!isHotelOperator()) return;
    setRooms(prev => prev.filter(r => {
      if (r.id !== id) return true;
      if (!isSameHotel(r.branch, lockedHotelBranch)) return true;
      return false;
    }));
    addAuditLog('ROOM_DELETED', `Deleted room ${id}`, lockedHotelBranch);
  };

  const addBooking = (bookingData: Omit<Booking, 'id' | 'createdAt' | 'qrCode'>) => {
    const newId = `BK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking: Booking = {
      ...bookingData,
      id: newId,
      createdAt: new Date().toISOString().split('T')[0],
      qrCode: `M2-${newId}-${bookingData.roomNumber}-${bookingData.guestName.substring(0, 4).toUpperCase()}`
    };
    setBookings(prev => [newBooking, ...prev]);

    // Auto Invoice
    const newInvoice: Invoice = {
      id: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
      invoiceNumber: `INV-M2-${Math.floor(1000 + Math.random() * 9000)}`,
      bookingId: newId,
      guestName: bookingData.guestName,
      guestEmail: bookingData.guestEmail,
      roomNumber: bookingData.roomNumber,
      branch: bookingData.branch,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: bookingData.checkOut,
      items: [{ description: `${bookingData.roomType} Stay`, quantity: 1, unitPrice: bookingData.totalAmount, total: bookingData.totalAmount }],
      subtotal: bookingData.totalAmount,
      tax: bookingData.totalAmount * 0.075,
      discount: 0,
      totalAmount: bookingData.totalAmount,
      status: bookingData.paymentStatus === 'paid' ? 'paid' : 'unpaid'
    };
    setInvoices(prev => [newInvoice, ...prev]);

    // Notification
    const newNotif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'New Reservation Confirmed',
      message: `${bookingData.guestName} booked Room ${bookingData.roomNumber} (${bookingData.roomType}) at ${bookingData.branch}.`,
      timestamp: 'Just now',
      type: 'booking',
      read: false,
      branch: bookingData.branch
    };
    setNotifications(prev => [newNotif, ...prev]);
    addAuditLog('BOOKING_CREATED', `Created booking ${newId} for Room #${bookingData.roomNumber}`, bookingData.branch);
    return newBooking;
  };

  /**
   * Guest submits the full 8-field booking request form from the Global Gallery or Room view.
   * - Routes directly to the owning hotel's Reception (pending_acceptance).
   * - Manager receives ONLY a concise activity notification (no NIN, WhatsApp, or address details).
   * - Room is NOT reserved until Reception confirms payment.
   */
  const submitGuestBookingRequest = (params: {
    guestName: string;
    guestEmail?: string;
    whatsappNumber: string;
    ninNumber: string;
    addressLga: string;
    state: string;
    nationality: string;
    arrivalTime: string;
    arrivalDate: string;
    checkOut: string;
    nights: number;
    room: Room;
    branch: string;
    totalGuests?: number;
    specialRequests?: string;
  }): Booking => {
    const newId = `BK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const totalAmount = params.room.pricePerNight * Math.max(1, params.nights);
    const resolvedBranch = params.branch || params.room.branch;
    const newBooking: Booking = {
      id: newId,
      guestId: currentUser.id || 'guest-1',
      guestName: params.guestName.trim(),
      guestEmail: params.guestEmail?.trim() || currentUser.email || 'guest@m2hotels.com',
      guestPhone: params.whatsappNumber.trim(),
      whatsappNumber: params.whatsappNumber.trim(),
      ninNumber: params.ninNumber.trim(),
      addressLga: params.addressLga.trim(),
      state: params.state.trim(),
      nationality: params.nationality.trim(),
      arrivalTime: params.arrivalTime,
      arrivalDate: params.arrivalDate,
      roomId: params.room.id,
      roomNumber: params.room.number,
      roomType: params.room.type,
      category: params.room.category,
      branch: resolvedBranch,
      checkIn: params.arrivalDate,
      checkOut: params.checkOut,
      totalGuests: params.totalGuests || params.room.capacity || 2,
      totalAmount,
      status: 'pending_acceptance',
      paymentStatus: 'pending',
      roomImage: params.room.coverImage || params.room.images?.[0],
      specialRequests: params.specialRequests,
      createdAt: new Date().toISOString().split('T')[0],
      qrCode: `M2-${newId}-${params.room.number}-${params.guestName.trim().substring(0, 4).toUpperCase()}`
    };

    setBookings(prev => [newBooking, ...prev]);

    const newInvoice: Invoice = {
      id: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
      invoiceNumber: `INV-M2-${Math.floor(1000 + Math.random() * 9000)}`,
      bookingId: newId,
      guestName: newBooking.guestName,
      guestEmail: newBooking.guestEmail,
      roomNumber: newBooking.roomNumber,
      branch: resolvedBranch,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: params.checkOut,
      items: [{ description: `${params.room.type} (${params.nights} nights)`, quantity: 1, unitPrice: totalAmount, total: totalAmount }],
      subtotal: totalAmount,
      tax: 0,
      discount: 0,
      totalAmount,
      status: 'unpaid'
    };
    setInvoices(prev => [newInvoice, ...prev]);

    // Concise notification (NO NIN / WhatsApp / Address — safe for Manager activity feed too)
    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'New Booking Request',
      message: `New booking request (${newId}) for Room #${params.room.number} at ${resolvedBranch} — awaiting Reception review.`,
      timestamp: 'Just now',
      type: 'booking',
      read: false,
      branch: resolvedBranch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog(
      'BOOKING_REQUEST_SUBMITTED',
      `New booking request ${newId} for Room #${params.room.number} (${params.room.type}) — awaiting Reception review.`,
      resolvedBranch
    );

    return newBooking;
  };

  /**
   * Reception accepts a booking request and sends bank/payment details to the Guest via Chat.
   */
  const acceptBookingWithPaymentDetails = (
    bookingId: string,
    details: Omit<BookingPaymentDetails, 'sentAt' | 'sentBy'>
  ): Booking | null => {
    const existing = bookings.find(b => b.id === bookingId);
    if (!existing) return null;

    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const paymentDetails: BookingPaymentDetails = {
      ...details,
      currency: details.currency || 'NGN',
      sentAt: nowStamp,
      sentBy: currentUser.name || 'Front Desk Reception'
    };

    const updated: Booking = {
      ...existing,
      status: 'accepted_awaiting_payment',
      paymentDetails,
      acceptedAt: nowStamp,
      acceptedBy: currentUser.name || 'Front Desk Reception'
    };

    setBookings(prev => prev.map(b => (b.id === bookingId ? updated : b)));

    // Deliver payment instructions directly to Guest via Reception Chat
    const msgId = getUniqueId('msg');
    const paymentMsg: ChatMessage = {
      id: msgId,
      senderId: currentUser.id || 'reception-1',
      senderName: currentUser.name || 'Front Desk Reception',
      senderRole: 'reception',
      senderAvatar: currentUser.avatar,
      recipientId: existing.guestId || 'guest-1',
      recipientRole: 'guest',
      recipientName: existing.guestName,
      branch: existing.branch,
      channel: 'reception',
      bookingId: existing.id,
      content: [
        `✅ Booking Request Accepted (${existing.id}) — Room #${existing.roomNumber} (${existing.roomType})`,
        `Hotel: ${existing.branch}`,
        ``,
        `Please make payment to reserve your room:`,
        `• Bank: ${paymentDetails.bankName}`,
        `• Account Name: ${paymentDetails.accountName}`,
        `• Account Number: ${paymentDetails.accountNumber}`,
        `• Amount: ${formatCurrency(paymentDetails.amount)}`,
        paymentDetails.referenceNote ? `• Note/Ref: ${paymentDetails.referenceNote}` : '',
        ``,
        `After payment, kindly upload/send your payment receipt here in Chat so we can confirm and reserve Room #${existing.roomNumber} for you.`
      ].filter(Boolean).join('\n'),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
      status: 'delivered',
      read: false,
      lastSeen: 'Just now'
    };
    setChatMessages(prev => [...prev, paymentMsg]);
    realTimeSync.broadcastMessage(paymentMsg);

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Booking Accepted — Payment Sent',
      message: `Reception accepted ${existing.id} for Room #${existing.roomNumber} and sent payment details to guest.`,
      timestamp: 'Just now',
      type: 'booking',
      read: false,
      branch: existing.branch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog(
      'BOOKING_ACCEPTED_PAYMENT_SENT',
      `Accepted booking ${existing.id} (Room #${existing.roomNumber}); payment details sent — awaiting receipt.`,
      existing.branch
    );

    return updated;
  };

  /**
   * Guest submits evidence of payment (receipt image) via Chat to Reception.
   */
  const submitPaymentEvidenceToChat = (
    bookingId: string,
    params: { receiptImageUrl: string; fileName?: string; reference?: string; note?: string }
  ): boolean => {
    const existing = bookings.find(b => b.id === bookingId);
    if (!existing) return false;

    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setBookings(prev =>
      prev.map(b =>
        b.id === bookingId
          ? {
              ...b,
              paymentEvidence: {
                receiptImageUrl: params.receiptImageUrl,
                fileName: params.fileName || 'payment-receipt.png',
                reference: params.reference?.trim() || '',
                note: params.note?.trim() || '',
                submittedAt: nowStamp
              }
            }
          : b
      )
    );

    const msgId = getUniqueId('msg');
    const captionLines = [
      `🧾 Payment Receipt / Evidence (${existing.id}) — Room #${existing.roomNumber}`,
      `Amount: ${formatCurrency(existing.paymentDetails?.amount || existing.totalAmount)}`,
      params.reference ? `Ref: ${params.reference}` : '',
      params.note ? `Note: ${params.note}` : ''
    ].filter(Boolean);

    const receiptMsg: ChatMessage = {
      id: msgId,
      senderId: existing.guestId || currentUser.id || 'guest-1',
      senderName: existing.guestName || currentUser.name || 'Guest',
      senderRole: 'guest',
      senderAvatar: currentUser.avatar,
      recipientId: 'reception-1',
      recipientRole: 'reception',
      recipientName: `Front Desk (${existing.branch})`,
      branch: existing.branch,
      channel: 'guest',
      bookingId: existing.id,
      content: captionLines.join('\n'),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'image',
      mediaUrl: params.receiptImageUrl,
      attachmentUrl: params.receiptImageUrl,
      attachmentType: 'receipt',
      fileName: params.fileName || 'payment-receipt.png',
      status: 'delivered',
      read: false,
      lastSeen: 'Just now'
    };
    setChatMessages(prev => [...prev, receiptMsg]);
    realTimeSync.broadcastMessage(receiptMsg);

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Payment Receipt Received',
      message: `Payment evidence sent via chat for ${existing.id} (Room #${existing.roomNumber}) — ready for Reception verification.`,
      timestamp: 'Just now',
      type: 'payment',
      read: false,
      branch: existing.branch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog(
      'PAYMENT_EVIDENCE_SUBMITTED',
      `Payment receipt submitted via chat for ${existing.id} (Room #${existing.roomNumber}).`,
      existing.branch
    );

    return true;
  };

  /**
   * Reception verifies payment evidence, marks booking paid & confirmed, and reserves the room.
   */
  const confirmBookingPaymentAndReserve = (bookingId: string): Booking | null => {
    const existing = bookings.find(b => b.id === bookingId);
    if (!existing) return null;

    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updated: Booking = {
      ...existing,
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentMethod: existing.paymentMethod || 'Bank Transfer',
      paymentConfirmedAt: nowStamp,
      paymentConfirmedBy: currentUser.name || 'Front Desk Reception'
    };

    setBookings(prev => prev.map(b => (b.id === bookingId ? updated : b)));

    // Reserve the room in the owning hotel inventory
    setRooms(prev =>
      prev.map(r =>
        r.id === existing.roomId || (r.number === existing.roomNumber && r.branch === existing.branch)
          ? {
              ...r,
              status: 'reserved',
              isPaid: true,
              currentGuestName: existing.guestName,
              currentBookingId: existing.id,
              lastCheckInOutTime: nowStamp
            }
          : r
      )
    );

    // Mark invoice paid & record payment entry
    setInvoices(prev => prev.map(inv => (inv.bookingId === existing.id ? { ...inv, status: 'paid' } : inv)));
    const newPayment: Payment = {
      id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
      bookingId: existing.id,
      guestName: existing.guestName,
      guestEmail: existing.guestEmail,
      roomNumber: existing.roomNumber,
      branch: existing.branch,
      amount: existing.paymentDetails?.amount || existing.totalAmount,
      currency: 'NGN',
      method: 'Bank Transfer',
      status: 'successful',
      date: nowStamp,
      reference: existing.paymentEvidence?.reference || `TX-VER-${Date.now().toString(36).toUpperCase()}`,
      description: `Verified payment for ${existing.roomType} (Room #${existing.roomNumber}) at ${existing.branch}`,
      payerDetails: existing.guestName,
      receiptUrl: existing.paymentEvidence?.receiptImageUrl
    };
    setPayments(prev => [newPayment, ...prev]);

    // Notify Guest via Chat that room is reserved and Check-In is now unlocked
    const msgId = getUniqueId('msg');
    const confirmMsg: ChatMessage = {
      id: msgId,
      senderId: currentUser.id || 'reception-1',
      senderName: currentUser.name || 'Front Desk Reception',
      senderRole: 'reception',
      senderAvatar: currentUser.avatar,
      recipientId: existing.guestId || 'guest-1',
      recipientRole: 'guest',
      recipientName: existing.guestName,
      branch: existing.branch,
      channel: 'reception',
      bookingId: existing.id,
      content: `🎉 Payment Confirmed & Room Reserved!\nBooking: ${existing.id}\nRoom #${existing.roomNumber} (${existing.roomType}) at ${existing.branch} is now reserved for you. You may now Check In from "My Reservations".`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'text',
      status: 'delivered',
      read: false,
      lastSeen: 'Just now'
    };
    setChatMessages(prev => [...prev, confirmMsg]);
    realTimeSync.broadcastMessage(confirmMsg);

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Payment Verified — Room Reserved',
      message: `Room #${existing.roomNumber} at ${existing.branch} is now reserved (Booking ${existing.id} paid).`,
      timestamp: 'Just now',
      type: 'payment',
      read: false,
      branch: existing.branch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog(
      'BOOKING_PAYMENT_CONFIRMED',
      `Confirmed payment & reserved Room #${existing.roomNumber} for booking ${existing.id}.`,
      existing.branch
    );

    return updated;
  };

  /**
   * Guest self Check-In — strictly permitted ONLY after Reception confirms payment.
   */
  const guestCheckInBooking = (bookingId: string): { ok: boolean; error?: string } => {
    const existing = bookings.find(b => b.id === bookingId);
    if (!existing) return { ok: false, error: 'Booking not found.' };
    if (existing.paymentStatus !== 'paid' || existing.status !== 'confirmed') {
      return {
        ok: false,
        error: 'Check-In is allowed only after your payment is confirmed and your room is reserved by Reception.'
      };
    }
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setBookings(prev =>
      prev.map(b => (b.id === bookingId ? { ...b, status: 'checked_in', checkedInAt: nowStamp } : b))
    );
    liveCheckInRoom(existing.roomId, existing.guestName, existing.id);
    return { ok: true };
  };

  /**
   * Guest self Check-Out — permitted once checked in, releasing the room for housekeeping.
   */
  const guestCheckOutBooking = (bookingId: string): { ok: boolean; error?: string } => {
    const existing = bookings.find(b => b.id === bookingId);
    if (!existing) return { ok: false, error: 'Booking not found.' };
    if (existing.status !== 'checked_in') {
      return { ok: false, error: 'Only checked-in stays can be checked out.' };
    }
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setBookings(prev =>
      prev.map(b => (b.id === bookingId ? { ...b, status: 'checked_out', checkedOutAt: nowStamp } : b))
    );
    liveCheckOutRoom(existing.roomId);
    return { ok: true };
  };

  const updateBookingStatus = (id: string, status: Booking['status']) => {
    setBookings(prev => prev.map(b => {
      if (b.id === id) {
        if (status === 'checked_in') {
          liveCheckInRoom(b.roomId, b.guestName, b.id);
        } else if (status === 'checked_out') {
          liveCheckOutRoom(b.roomId);
        }
        return { ...b, status };
      }
      return b;
    }));
    addAuditLog('BOOKING_STATUS_CHANGE', `Changed booking ${id} status to ${status}`);
  };

  const cancelBooking = (id: string) => {
    const targetBooking = bookings.find(b => b.id === id);
    if (targetBooking) {
      setRooms(prev => prev.map(r => (r.id === targetBooking.roomId || r.number === targetBooking.roomNumber) ? { ...r, status: 'available', checkInStatus: 'none', isPaid: false } : r));
      setBookings(prev => prev.filter(b => b.id !== id));
      addAuditLog('BOOKING_CANCELLED', `Cancelled booking ${id} for ${targetBooking.guestName}`);
    }
  };

  const transferBookingRoom = (bookingId: string, newRoomNumber: string) => {
    const targetRoom = rooms.find(r => r.number === newRoomNumber);
    if (!targetRoom) return false;

    setBookings(prev => prev.map(b => {
      if (b.id === bookingId) {
        const oldRoom = rooms.find(r => r.number === b.roomNumber || r.id === b.roomId);
        if (oldRoom) {
          setRooms(rList => rList.map(r => r.id === oldRoom.id ? { ...r, status: 'cleaning', checkInStatus: 'none' } : r));
        }
        setRooms(rList => rList.map(r => r.id === targetRoom.id ? { ...r, status: 'occupied', checkInStatus: 'checked_in', currentGuestName: b.guestName, currentBookingId: b.id } : r));

        return {
          ...b,
          roomId: targetRoom.id,
          roomNumber: targetRoom.number,
          roomType: targetRoom.type,
          branch: targetRoom.branch
        };
      }
      return b;
    }));

    addAuditLog('ROOM_TRANSFERRED', `Transferred booking ${bookingId} to Room ${targetRoom.number}`);
    return true;
  };

  // Payment processing
  const addPayment = (paymentData: Omit<Payment, 'id' | 'date' | 'reference'>) => {
    const ref = `TX-NIG-${Math.floor(100000000 + Math.random() * 900000000)}`;
    const newPayment: Payment = {
      ...paymentData,
      id: `PAY-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reference: ref
    };
    setPayments(prev => [newPayment, ...prev]);

    // Deduct or add to wallet if applicable
    if (paymentData.description?.toLowerCase().includes('top-up')) {
      setCurrentUser(prev => ({ ...prev, walletBalance: (prev.walletBalance || 0) + paymentData.amount }));
    } else if (paymentData.method === 'Wallet') {
      setCurrentUser(prev => ({ ...prev, walletBalance: Math.max(0, (prev.walletBalance || 0) - paymentData.amount) }));
    }

    // Auto mark matching invoice as paid
    if (paymentData.bookingId) {
      setInvoices(prev => prev.map(inv => inv.bookingId === paymentData.bookingId ? { ...inv, status: 'paid' } : inv));
      setBookings(prev => prev.map(b => b.id === paymentData.bookingId ? { ...b, paymentStatus: 'paid' } : b));
    }

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Payment Received',
      message: `Received ${formatCurrency(paymentData.amount)} via ${paymentData.method} for ${paymentData.guestName}.`,
      timestamp: 'Just now',
      type: 'payment',
      read: false,
      branch: paymentData.branch || selectedBranch
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog('PAYMENT_RECEIVED', `Received ${formatCurrency(paymentData.amount)} via ${paymentData.method}`);
    return newPayment;
  };

  // Hotel Bank Accounts
  const hotelAccountsList = hotelAccounts;

  const updateHotelAccount = (id: string, data: Partial<HotelAccountDetail>) => {
    setHotelAccounts(prev => prev.map(acc => acc.id === id ? { ...acc, ...data } : acc));
    addAuditLog('HOTEL_ACCOUNT_UPDATED', `Updated hotel bank account ${id}`);
  };

  const toggleHotelAccountStatus = (id: string, target: 'reception' | 'guest') => {
    setHotelAccounts(prev => prev.map(acc => {
      if (acc.id === id) {
        return target === 'reception'
          ? { ...acc, isActiveForReception: !acc.isActiveForReception }
          : { ...acc, isActiveForGuest: !acc.isActiveForGuest };
      }
      return acc;
    }));
    addAuditLog('HOTEL_ACCOUNT_TOGGLED', `Toggled ${target} status for account ${id}`);
  };

  const addHotelAccount = (account: Omit<HotelAccountDetail, 'id'>) => {
    const newAcc: HotelAccountDetail = {
      ...account,
      id: getUniqueId('acc')
    };
    setHotelAccounts(prev => [...prev, newAcc]);
    addAuditLog('HOTEL_ACCOUNT_ADDED', `Added new bank account ${account.bankName} (${account.accountNumber})`);
  };

  // Branch operations
  const toggleBranchStatus = (branchId: string) => {
    setBranches(prev => prev.map(b => {
      if (b.id === branchId) {
        const nextStatus = b.status === 'active' ? 'inactive' : 'active';
        return { ...b, status: nextStatus };
      }
      return b;
    }));
    addAuditLog('BRANCH_STATUS_TOGGLED', `Toggled branch ${branchId} status`);
  };

  const addBranch = (branchData: Omit<HotelBranch, 'id'>) => {
    const newBranch: HotelBranch = {
      ...branchData,
      id: getUniqueId('br')
    };
    const nextBranches = [...branches, newBranch];
    setBranches(nextBranches);
    const branchIndex = nextBranches.length - 1;
    const starterRooms = ensureTwentyRoomsForBranch(newBranch.name, rooms, branchIndex);
    const starterGallery = buildSampleGalleryImagesForHotel(newBranch.name, branchIndex);
    setRooms(prev => {
      const existingIds = new Set(prev.map(r => r.id));
      const newAdditions = starterRooms.filter(r => !existingIds.has(r.id));
      return newAdditions.length > 0 ? [...prev, ...newAdditions] : prev;
    });
    persistHotelPartition(newBranch, {
      rooms: starterRooms,
      services: [],
      schedules: [],
      bookings: [],
      orders: [],
      payments: [],
      staff: [],
      gallery: starterGallery
    });
    addAuditLog('BRANCH_CREATED', `Created new hotel, 20 sample rooms & 10 gallery photos for ${branchData.name} in ${branchData.city}`, branchData.name);
    void offlineEngine.enqueue({
      opType: 'workspace_upsert',
      hotelId: getHotelId(newBranch.name, [newBranch]),
      entityId: newBranch.id,
      payload: { branch: newBranch },
      actorRole: currentRole,
      actorId: currentUser.id
    });
  };

  const updateBranch = (branchId: string, data: Partial<Omit<HotelBranch, 'id'>>) => {
    const existing = branches.find(b => b.id === branchId);
    if (!existing) return;
    const isSuperAdmin = activePortal === 'super_admin' || currentRole === 'admin';
    if (!isSuperAdmin && !isHotelOperator()) return;
    // Manager & Reception may only rename/update their own assigned hotel
    if (isHotelOperator() && !isSameHotel(existing.name, lockedHotelBranch)) {
      return;
    }
    const nextName = data.name?.trim() || existing.name;
    const renamed = nextName !== existing.name;
    const updated: HotelBranch = {
      ...existing,
      ...data,
      name: nextName
    };
    setBranches(prev => prev.map(b => (b.id === branchId ? updated : b)));
    if (renamed) {
      const matchOld = (val?: string) => isSameHotel(val, existing.name);
      setManagerAccounts(prev => prev.map(m => (matchOld(m.branch) ? { ...m, branch: nextName } : m)));
      setReceptionAccounts(prev => prev.map(r => (matchOld(r.branch) ? { ...r, branch: nextName } : r)));
      setStaff(prev => prev.map(s => (matchOld(s.branch) ? { ...s, branch: nextName } : s)));
      setRooms(prev => prev.map(r => (matchOld(r.branch) ? { ...r, branch: nextName } : r)));
      setBookings(prev => prev.map(bk => (matchOld(bk.branch) ? { ...bk, branch: nextName } : bk)));
      setPayments(prev => prev.map(p => (matchOld(p.branch) ? { ...p, branch: nextName } : p)));
      setInvoices(prev => prev.map(inv => (matchOld(inv.branch) ? { ...inv, branch: nextName } : inv)));
      setOrders(prev => prev.map(o => (matchOld(o.branch) ? { ...o, branch: nextName } : o)));
      setSchedules(prev => prev.map(sc => (matchOld(sc.branch) ? { ...sc, branch: nextName } : sc)));
      setRoomServices(prev => prev.map(sv => (matchOld(sv.branch) ? { ...sv, branch: nextName } : sv)));
      setStaffAttendance(prev => prev.map(a => (matchOld(a.branch) ? { ...a, branch: nextName } : a)));
      setStaffRosters(prev => prev.map(r => (matchOld(r.branch) ? { ...r, branch: nextName } : r)));
      setLoginCodes(prev => prev.map(c => (matchOld(c.branch) ? { ...c, branch: nextName } : c)));
      setChatMessages(prev => prev.map(m => (matchOld(m.branch) ? { ...m, branch: nextName } : m)));
      setNotifications(prev => prev.map(n => (matchOld(n.branch) ? { ...n, branch: nextName } : n)));
      setAuthenticatedManager(prev => (prev && matchOld(prev.branch) ? { ...prev, branch: nextName } : prev));
      setAuthenticatedReception(prev => (prev && matchOld(prev.branch) ? { ...prev, branch: nextName } : prev));
      setCurrentUser(prev => (matchOld(prev.branch) ? { ...prev, branch: nextName } : prev));
      if (matchOld(selectedBranch)) {
        setSelectedBranch(nextName);
      }
    }
    void offlineEngine.enqueue({
      opType: 'workspace_upsert',
      hotelId: getHotelId(updated.name, [updated]),
      entityId: updated.id,
      payload: { branch: updated },
      actorRole: currentRole,
      actorId: currentUser.id
    });
    addAuditLog(
      'BRANCH_UPDATED',
      renamed ? `Updated & renamed hotel "${existing.name}" → "${nextName}"` : `Updated hotel details for "${nextName}"`,
      nextName
    );
  };

  const deleteBranch = async (branchId: string, removeLinkedAccounts = true): Promise<{ cloudDeleted: boolean }> => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can delete registered hotels.');
    }
    const target = branches.find(b => b.id === branchId);
    if (!target) return { cloudDeleted: false };

    const targetNameLower = target.name.trim().toLowerCase();
    const linkedManagers = managerAccounts.filter(m => m.branch.trim().toLowerCase() === targetNameLower);
    const linkedReceptions = receptionAccounts.filter(r => r.branch.trim().toLowerCase() === targetNameLower);

    // 1. Delete from Firestore database (workspace, subcollections, branch, and linked UID accounts)
    let cloudDeleted = false;
    try {
      cloudDeleted = await deleteHotelFromCloud({
        branch: target,
        managerUids: removeLinkedAccounts ? linkedManagers.map(m => m.uid) : [],
        receptionUids: removeLinkedAccounts ? linkedReceptions.map(r => r.uid) : []
      });
    } catch {
      cloudDeleted = false;
    }

    // 2. Delete isolated localStorage partition and queued offline ops for this hotel
    removeHotelPartition(target);
    void offlineEngine.clearTenantQueue(getHotelId(target.name, [target]));

    // 3. Remove hotel and its scoped records from application state
    setBranches(prev => prev.filter(b => b.id !== branchId));
    setRooms(prev => prev.filter(r => r.branch.trim().toLowerCase() !== targetNameLower));
    setBookings(prev => prev.filter(bk => bk.branch.trim().toLowerCase() !== targetNameLower));
    setOrders(prev => prev.filter(o => o.branch.trim().toLowerCase() !== targetNameLower));
    setPayments(prev => prev.filter(p => p.branch.trim().toLowerCase() !== targetNameLower));
    setSchedules(prev => prev.filter(sc => sc.branch.trim().toLowerCase() !== targetNameLower));
    setRoomServices(prev => prev.filter(sv => sv.branch.trim().toLowerCase() !== targetNameLower));
    setStaff(prev => prev.filter(st => st.branch.trim().toLowerCase() !== targetNameLower));
    setHotelAccounts(prev => prev.filter(ha => ha.branch.trim().toLowerCase() !== targetNameLower));
    setLoginCodes(prev => prev.filter(lc => lc.branch.trim().toLowerCase() !== targetNameLower));

    if (removeLinkedAccounts) {
      const mgrUidSet = new Set(linkedManagers.map(m => m.uid));
      const recUidSet = new Set(linkedReceptions.map(r => r.uid));
      setManagerAccounts(prev => prev.filter(m => !mgrUidSet.has(m.uid)));
      setReceptionAccounts(prev => prev.filter(r => !recUidSet.has(r.uid)));
    }

    if (selectedBranch.trim().toLowerCase() === targetNameLower) {
      setSelectedBranch('All Branches');
    }

    addAuditLog(
      'BRANCH_DELETED',
      `Deleted hotel "${target.name}" (${target.city}) from app${removeLinkedAccounts ? `, removed ${linkedManagers.length} manager(s) & ${linkedReceptions.length} reception account(s)` : ''}${cloudDeleted ? ', and removed from Firestore database' : ''}.`,
      target.name
    );

    return { cloudDeleted };
  };

  // Staff & Nigerian Payroll operations
  const updateStaffMember = (staffId: string, data: Partial<StaffMember>) => {
    setStaff(prev => prev.map(s => s.id === staffId ? { ...s, ...data } : s));
    addAuditLog('STAFF_UPDATED', `Updated staff record for ID ${staffId}`);
  };

  const addStaffMember = (staffData: Omit<StaffMember, 'id'>) => {
    const newStaff: StaffMember = {
      ...staffData,
      id: getUniqueId('st')
    };
    setStaff(prev => [newStaff, ...prev]);
    addAuditLog('STAFF_ADDED', `Added staff member ${staffData.name} (${staffData.category}) to ${staffData.branch}`);
  };

  const deleteStaffMember = (staffId: string) => {
    setStaff(prev => prev.filter(s => s.id !== staffId));
    addAuditLog('STAFF_DELETED', `Deleted staff member ID ${staffId}`);
  };

  const payStaffMember = (staffId: string) => {
    const today = new Date().toISOString().split('T')[0];
    let staffName = '';
    let staffSalary = 0;
    setStaff(prev => prev.map(s => {
      if (s.id === staffId) {
        staffName = s.name;
        staffSalary = s.monthlySalary;
        return {
          ...s,
          payrollStatus: 'paid',
          lastPaidDate: today
        };
      }
      return s;
    }));

    // Record in central payment ledger
    addPayment({
      bookingId: `PAYROLL-${staffId}`,
      guestName: staffName,
      amount: staffSalary,
      method: 'Bank Transfer',
      status: 'successful',
      description: `August Monthly Staff Salary Disbursement to ${staffName}`
    });

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Salary Disbursed',
      message: `Disbursed ₦${staffSalary.toLocaleString()} monthly salary to ${staffName}. Direct NIP settlement successful.`,
      timestamp: 'Just now',
      type: 'system',
      read: false
    };
    setNotifications(prev => [notif, ...prev]);
  };

  const payAllStaffInBranch = (branchName: string) => {
    const today = new Date().toISOString().split('T')[0];
    let totalPaid = 0;
    let count = 0;

    setStaff(prev => prev.map(s => {
      if (branchName === 'All Branches' || s.branch === branchName) {
        totalPaid += s.monthlySalary;
        count++;
        return {
          ...s,
          payrollStatus: 'paid',
          lastPaidDate: today
        };
      }
      return s;
    }));

    addPayment({
      bookingId: `BATCH-PAYROLL-${Date.now()}`,
      guestName: `${branchName} Staff Roster (${count} staff)`,
      amount: totalPaid,
      method: 'Bank Transfer',
      status: 'successful',
      description: `Batch Salary Disbursement for ${branchName} (${count} staff members)`
    });

    const notif: NotificationItem = {
      id: getUniqueId('notif'),
      title: 'Batch Payroll Cleared',
      message: `Cleared ₦${totalPaid.toLocaleString()} across ${count} staff members at ${branchName}.`,
      timestamp: 'Just now',
      type: 'system',
      read: false
    };
    setNotifications(prev => [notif, ...prev]);
    addAuditLog('BATCH_PAYROLL_CLEARED', `Batch paid ₦${totalPaid.toLocaleString()} to ${count} staff at ${branchName}`);
  };

  // Reception Code Generator Hub
  const generateLoginCode = (branch: string, assignedStaffName: string, role: 'reception' | 'admin_staff' = 'reception'): ReceptionLoginCode => {
    const branchPrefix = branch.includes('Lagos') ? 'M2-VI' : branch.includes('Abuja') ? 'M2-ABJ' : branch.includes('Port') ? 'M2-PH' : 'M2-IKJ';
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const codeStr = `${branchPrefix}-${randNum}`;

    const newCode: ReceptionLoginCode = {
      id: getUniqueId('code'),
      code: codeStr,
      branch,
      assignedStaffName,
      role,
      status: 'active',
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      expiresAt: '2026-12-31 23:59',
      generatedBy: currentUser.name
    };

    setLoginCodes(prev => [newCode, ...prev]);
    addAuditLog('LOGIN_CODE_GENERATED', `Generated code ${codeStr} for ${assignedStaffName} at ${branch}`);
    return newCode;
  };

  const revokeLoginCode = (codeId: string) => {
    setLoginCodes(prev => prev.map(c => c.id === codeId ? { ...c, status: 'revoked' } : c));
    addAuditLog('LOGIN_CODE_REVOKED', `Revoked reception login code ID ${codeId}`);
  };

  const validateLoginCode = (code: string, branch: string): boolean => {
    const trimmed = code.trim().toUpperCase();
    const found = loginCodes.find(c => c.code.toUpperCase() === trimmed && c.status === 'active' && (c.branch === branch || c.branch === 'All Branches'));
    return Boolean(found);
  };

  // =========================================================================
  // MANAGER ROLE CREATION, CREDENTIAL ENGINE & BRANCH-ISOLATED AUTHENTICATION
  // =========================================================================
  const appendManagerAudit = (
    managerUid: string,
    managerName: string,
    branch: string,
    action: ManagerAuditAction,
    details: string,
    actorName = currentUser.name,
    actorRole: UserRole = currentRole
  ) => {
    const entry: ManagerAccountAuditEntry = {
      id: getUniqueId('mgraud'),
      managerUid,
      managerName,
      branch,
      action,
      details,
      performedBy: actorName,
      performedByRole: actorRole,
      timestamp: new Date().toISOString()
    };
    setManagerAuditLogs(prev => [entry, ...prev].slice(0, 300));
    addAuditLog(`MANAGER_${action}`, `[${managerUid}] ${details}`, branch);
    void createCloudAuditLog(`MANAGER_${action}`, `[${managerUid}] ${details}`, branch).catch(() => {});
  };

  const createManagerAccount: AppContextType['createManagerAccount'] = async ({
    fullName,
    phone,
    email,
    branch,
    status = 'active',
    notes,
    preferredUid
  }) => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can create Manager accounts.');
    }
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanBranch = branch.trim();
    if (cleanName.length < 2) throw new Error('Manager full name is required.');
    if (cleanPhone.length < 5) throw new Error('Valid phone number is required.');
    if (!cleanBranch) throw new Error('Please assign a hotel branch.');

    const existingUids = managerAccounts.map(m => m.uid);
    const normalizedPreferred = preferredUid?.trim().toUpperCase();
    const canUsePreferred =
      normalizedPreferred &&
      isManagerUidFormat(normalizedPreferred) &&
      !existingUids.some(u => u.toUpperCase() === normalizedPreferred);
    const uid = canUsePreferred ? normalizedPreferred : generateManagerUid(cleanBranch, existingUids);
    const temporaryPassword = DEFAULT_ROLE_PASSWORD;
    const hashed = await hashPasswordPBKDF2(temporaryPassword, undefined, PBKDF2_ITERATIONS);
    const nowIso = new Date().toISOString();

    const newAccount: ManagerAccount = {
      id: getUniqueId('mgr'),
      uid,
      fullName: cleanName,
      phone: cleanPhone,
      email: email?.trim() || undefined,
      branch: cleanBranch,
      role: 'manager',
      status,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: currentUser.name || 'Super Admin',
      failedLoginAttempts: 0,
      lockedUntil: null,
      notes: notes?.trim() || undefined
    };

    setManagerAccounts(prev => [newAccount, ...prev]);

    // Register inside branch staff list without duplicating
    setStaff(prev => {
      if (prev.some(s => s.id === uid)) return prev;
      const newStaffEntry: StaffMember = {
        id: uid,
        name: cleanName,
        role: 'Branch Manager',
        category: 'Manager',
        branch: cleanBranch,
        email: email?.trim() || `${uid.toLowerCase()}@m2hotels.com`,
        phone: cleanPhone,
        status: status === 'active' ? 'on_duty' : 'off_duty',
        rating: 5.0,
        accountNumber: 'PENDING-HR',
        bankName: 'Not Configured',
        accountName: cleanName,
        bvn: 'PROTECTED',
        nin: 'PROTECTED',
        avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80',
        monthlySalary: 0,
        payrollStatus: 'pending'
      };
      return [newStaffEntry, ...prev];
    });

    // Ensure the hotel itself is registered in Hotels Management with an isolated partition
    const existingBranch = branches.find(b => b.name.toLowerCase() === cleanBranch.toLowerCase());
    if (existingBranch) {
      setBranches(prev => prev.map(b => (b.id === existingBranch.id ? { ...b, managerName: cleanName } : b)));
    } else {
      const autoBranch: HotelBranch = {
        id: getUniqueId('br'),
        name: cleanBranch,
        city: 'Nigeria',
        location: cleanBranch,
        address: 'Pending address update',
        phone: cleanPhone,
        totalRooms: 0,
        occupiedRooms: 0,
        occupancyRate: 0,
        revenueToday: 0,
        managerName: cleanName,
        status: status === 'active' ? 'active' : 'inactive',
        totalStaff: 1,
        receptionAdminsCount: 0,
        roomServicesCount: 0
      };
      const nextIndex = branches.length;
      const starterRooms = ensureTwentyRoomsForBranch(autoBranch.name, rooms, nextIndex);
      const starterGallery = buildSampleGalleryImagesForHotel(autoBranch.name, nextIndex);
      setBranches(prev => [...prev, autoBranch]);
      setRooms(prev => {
        const existingIds = new Set(prev.map(r => r.id));
        const newAdditions = starterRooms.filter(r => !existingIds.has(r.id));
        return newAdditions.length > 0 ? [...prev, ...newAdditions] : prev;
      });
      persistHotelPartition(autoBranch, {
        rooms: starterRooms,
        services: [],
        schedules: [],
        bookings: [],
        orders: [],
        payments: [],
        staff: [],
        gallery: starterGallery
      });
      void offlineEngine.enqueue({
        opType: 'workspace_upsert',
        hotelId: getHotelId(autoBranch.name, [autoBranch]),
        entityId: autoBranch.id,
        payload: { branch: autoBranch },
        actorRole: currentRole,
        actorId: currentUser.id
      });
      addAuditLog('BRANCH_CREATED', `Auto-registered hotel "${cleanBranch}" with 20 sample rooms & 10 gallery photos during manager provisioning for ${cleanName}.`, cleanBranch);
    }

    const cloudSynced = await syncManagerAccountToCloud(newAccount, true);
    appendManagerAudit(
      uid,
      cleanName,
      cleanBranch,
      'CREATED',
      `Provisioned Manager account for ${cleanName} assigned to ${cleanBranch} (status: ${status}).`
    );
    appendManagerAudit(
      uid,
      cleanName,
      cleanBranch,
      'CREDENTIAL_GENERATED',
      `Assigned default role password hashed with salted PBKDF2-SHA256.`
    );

    return { account: newAccount, temporaryPassword, cloudSynced };
  };

  const setManagerAccountStatus: AppContextType['setManagerAccountStatus'] = async (
    managerUid,
    status,
    reason
  ) => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can change Manager account status.');
    }
    const target = managerAccounts.find(m => m.uid === managerUid);
    if (!target) return;

    const updated: ManagerAccount = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
      ...(status === 'active' ? { failedLoginAttempts: 0, lockedUntil: null } : {})
    };
    setManagerAccounts(prev => prev.map(m => (m.uid === managerUid ? updated : m)));
    setStaff(prev =>
      prev.map(s => (s.id === managerUid ? { ...s, status: status === 'active' ? 'on_duty' : 'off_duty' } : s))
    );
    await syncManagerAccountToCloud(updated, false);

    const action: ManagerAuditAction =
      status === 'active' ? 'ACTIVATED' : status === 'suspended' ? 'SUSPENDED' : 'REVOKED';
    appendManagerAudit(
      target.uid,
      target.fullName,
      target.branch,
      action,
      reason ? `${action} Manager account: ${reason}` : `${action} Manager account by Super Admin.`
    );
    if (status !== 'active' && authenticatedManager?.uid === managerUid) {
      setAuthenticatedManager(null);
      setIsLoggedIn(false);
    }
  };

  const resetManagerPassword: AppContextType['resetManagerPassword'] = async (managerUid) => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can reset Manager credentials.');
    }
    const target = managerAccounts.find(m => m.uid === managerUid);
    if (!target) return null;

    const temporaryPassword = DEFAULT_ROLE_PASSWORD;
    const hashed = await hashPasswordPBKDF2(temporaryPassword, undefined, PBKDF2_ITERATIONS);
    const updated: ManagerAccount = {
      ...target,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      updatedAt: new Date().toISOString()
    };

    setManagerAccounts(prev => prev.map(m => (m.uid === managerUid ? updated : m)));
    const cloudSynced = await syncManagerAccountToCloud(updated, false);
    appendManagerAudit(
      target.uid,
      target.fullName,
      target.branch,
      'PASSWORD_RESET',
      `Password reset to default role password (PBKDF2-SHA256 hashed) by Super Admin.`
    );
    return { account: updated, temporaryPassword, cloudSynced };
  };

  const reassignManagerBranch: AppContextType['reassignManagerBranch'] = async (
    managerUid,
    newBranch
  ) => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can reassign Manager branches.');
    }
    const target = managerAccounts.find(m => m.uid === managerUid);
    if (!target || target.branch === newBranch) return;

    const oldBranch = target.branch;
    const updated: ManagerAccount = {
      ...target,
      branch: newBranch,
      updatedAt: new Date().toISOString()
    };
    setManagerAccounts(prev => prev.map(m => (m.uid === managerUid ? updated : m)));
    setStaff(prev => prev.map(s => (s.id === managerUid ? { ...s, branch: newBranch } : s)));
    setBranches(prev => prev.map(b => (b.name === newBranch ? { ...b, managerName: target.fullName } : b)));
    await syncManagerAccountToCloud(updated, false);
    appendManagerAudit(
      target.uid,
      target.fullName,
      newBranch,
      'BRANCH_CHANGED',
      `Reassigned from "${oldBranch}" to "${newBranch}".`
    );
  };

  const updateManagerAccount: AppContextType['updateManagerAccount'] = async (managerUid, patch) => {
    if (currentRole !== 'admin' && activePortal !== 'super_admin') {
      throw new Error('Only Super Admin can update Manager accounts.');
    }
    const target = managerAccounts.find(m => m.uid === managerUid);
    if (!target) return null;

    const nextName = patch.fullName?.trim() || target.fullName;
    const nextPhone = patch.phone?.trim() || target.phone;
    const nextEmail = patch.email !== undefined ? (patch.email.trim() || undefined) : target.email;
    const nextBranch = patch.branch?.trim() || target.branch;
    const nextNotes = patch.notes !== undefined ? (patch.notes.trim() || undefined) : target.notes;
    const nextStatus = patch.status || target.status;

    const updated: ManagerAccount = {
      ...target,
      fullName: nextName,
      phone: nextPhone,
      email: nextEmail,
      branch: nextBranch,
      notes: nextNotes,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
      ...(nextStatus === 'active' ? { failedLoginAttempts: 0, lockedUntil: null } : {})
    };

    setManagerAccounts(prev => prev.map(m => (m.uid === managerUid ? updated : m)));
    setStaff(prev =>
      prev.map(s =>
        s.id === managerUid
          ? {
              ...s,
              name: nextName,
              phone: nextPhone,
              email: nextEmail || s.email,
              branch: nextBranch,
              accountName: nextName,
              status: nextStatus === 'active' ? 'on_duty' : 'off_duty'
            }
          : s
      )
    );
    setBranches(prev =>
      prev.map(b => (b.name === nextBranch ? { ...b, managerName: nextName } : b))
    );
    await syncManagerAccountToCloud(updated, false);
    appendManagerAudit(
      updated.uid,
      updated.fullName,
      updated.branch,
      'PROFILE_UPDATED',
      `Updated manager details (name: ${updated.fullName}, phone: ${updated.phone}, branch: ${updated.branch}, status: ${updated.status}).`
    );
    return updated;
  };

  const authenticateManager: AppContextType['authenticateManager'] = async (uid, password) => {
    const cleanUid = uid.trim().toUpperCase();
    if (!cleanUid || !password) {
      return { ok: false, error: 'Please enter both your Manager UID and password.' };
    }
    const account = managerAccounts.find(m => m.uid.toUpperCase() === cleanUid);
    if (!account) {
      return { ok: false, error: 'Invalid Manager UID or password.' };
    }

    if (account.status === 'revoked') {
      appendManagerAudit(account.uid, account.fullName, account.branch, 'LOGIN_FAILED', 'Login blocked: account revoked.', account.fullName, 'manager');
      return { ok: false, error: 'This Manager account has been revoked. Contact Super Admin.' };
    }
    if (account.status === 'suspended') {
      appendManagerAudit(account.uid, account.fullName, account.branch, 'LOGIN_FAILED', 'Login blocked: account suspended.', account.fullName, 'manager');
      return { ok: false, error: 'This Manager account is suspended. Contact Super Admin.' };
    }

    const lockState = checkAccountLockout(account);
    if (lockState.locked) {
      return {
        ok: false,
        error: `Account temporarily locked due to repeated failed attempts. Try again in ${lockState.remainingMinutes} min.`
      };
    }

    const verified = await verifyPasswordPBKDF2(
      password,
      account.passwordHash,
      account.passwordSalt,
      account.passwordIterations || PBKDF2_ITERATIONS
    );

    if (!verified) {
      const nextAttempts = (account.failedLoginAttempts || 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString() : null;
      const updated: ManagerAccount = {
        ...account,
        failedLoginAttempts: nextAttempts,
        lockedUntil,
        updatedAt: new Date().toISOString()
      };
      setManagerAccounts(prev => prev.map(m => (m.uid === account.uid ? updated : m)));
      appendManagerAudit(
        account.uid,
        account.fullName,
        account.branch,
        shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        shouldLock
          ? `Account locked for 15 minutes after ${nextAttempts} failed login attempts.`
          : `Failed login attempt (${nextAttempts}/${MAX_FAILED_LOGIN_ATTEMPTS}).`,
        account.fullName,
        'manager'
      );
      return {
        ok: false,
        error: shouldLock
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : 'Invalid Manager UID or password.'
      };
    }

    // Verify canonical role from trusted record & branch assignment
    if (account.role !== 'manager') {
      return { ok: false, error: 'Unauthorized role configuration for this account.' };
    }

    const nowIso = new Date().toISOString();
    const updated: ManagerAccount = {
      ...account,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: nowIso,
      updatedAt: nowIso
    };
    setManagerAccounts(prev => prev.map(m => (m.uid === account.uid ? updated : m)));

    const session: ManagerAuthSession = {
      uid: account.uid,
      fullName: account.fullName,
      phone: account.phone,
      email: account.email,
      branch: account.branch,
      role: 'manager',
      mustChangePassword: account.mustChangePassword,
      authenticatedAt: nowIso
    };

    if (account.mustChangePassword) {
      return { ok: true, mustChangePassword: true, session };
    }

    setAuthenticatedManager(session);
    setCurrentUser(prev => ({
      ...prev,
      id: account.uid,
      name: account.fullName,
      email: account.email || `${account.uid.toLowerCase()}@m2hotels.com`,
      phone: account.phone,
      role: 'manager',
      branch: account.branch
    }));
    setSelectedBranch(account.branch);
    setActivePortal('manager');
    setIsLoggedIn(true);
    appendManagerAudit(
      account.uid,
      account.fullName,
      account.branch,
      'LOGIN_SUCCESS',
      `Manager authenticated into isolated branch "${account.branch}".`,
      account.fullName,
      'manager'
    );
    return { ok: true, mustChangePassword: false, session };
  };

  const changeManagerPassword: AppContextType['changeManagerPassword'] = async (
    managerUid,
    currentPassword,
    newPassword,
    completeLogin = false
  ) => {
    const cleanUid = managerUid.trim().toUpperCase();
    const account = managerAccounts.find(m => m.uid.toUpperCase() === cleanUid);
    if (!account) return { ok: false, error: 'Manager account not found.' };

    const validCurrent = await verifyPasswordPBKDF2(
      currentPassword,
      account.passwordHash,
      account.passwordSalt,
      account.passwordIterations || PBKDF2_ITERATIONS
    );
    if (!validCurrent) {
      return { ok: false, error: 'Current / temporary password is incorrect.' };
    }

    if (currentPassword === newPassword) {
      return { ok: false, error: 'New password must be different from your temporary password.' };
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { ok: false, error: strength.errors.join('. ') };
    }

    const hashed = await hashPasswordPBKDF2(newPassword, undefined, PBKDF2_ITERATIONS);
    const nowIso = new Date().toISOString();
    const updated: ManagerAccount = {
      ...account,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: completeLogin ? nowIso : account.lastLoginAt,
      updatedAt: nowIso
    };
    setManagerAccounts(prev => prev.map(m => (m.uid === account.uid ? updated : m)));
    await syncManagerAccountToCloud(updated, false);

    appendManagerAudit(
      account.uid,
      account.fullName,
      account.branch,
      'PASSWORD_CHANGED',
      `Manager changed password and cleared mandatory first-login reset flag.`,
      account.fullName,
      'manager'
    );

    if (completeLogin) {
      const session: ManagerAuthSession = {
        uid: account.uid,
        fullName: account.fullName,
        phone: account.phone,
        email: account.email,
        branch: account.branch,
        role: 'manager',
        mustChangePassword: false,
        authenticatedAt: nowIso
      };
      setAuthenticatedManager(session);
      setCurrentUser(prev => ({
        ...prev,
        id: account.uid,
        name: account.fullName,
        email: account.email || `${account.uid.toLowerCase()}@m2hotels.com`,
        phone: account.phone,
        role: 'manager',
        branch: account.branch
      }));
      setSelectedBranch(account.branch);
      setActivePortal('manager');
      setIsLoggedIn(true);
    } else if (authenticatedManager?.uid === account.uid) {
      setAuthenticatedManager(prev => (prev ? { ...prev, mustChangePassword: false } : null));
    }

    return { ok: true };
  };

  const logoutManagerSession = () => {
    setAuthenticatedManager(null);
    setIsLoggedIn(false);
  };

  // ---- Reception Staff UID Generation & Authentication Engine (Manager / Super Admin) ----
  const appendReceptionAudit = (
    receptionUid: string,
    receptionName: string,
    branch: string,
    action: ReceptionAuditAction,
    details: string,
    performedBy?: string,
    performedByRole?: UserRole
  ) => {
    const entry: ReceptionAccountAuditEntry = {
      id: getUniqueId('recaudit'),
      receptionUid,
      receptionName,
      branch,
      action,
      details,
      performedBy: performedBy || currentUser.name || (authenticatedManager ? authenticatedManager.fullName : 'Manager'),
      performedByRole: performedByRole || currentRole,
      timestamp: new Date().toISOString()
    };
    setReceptionAuditLogs(prev => [entry, ...prev].slice(0, 300));
    addAuditLog(`RECEPTION_${action}`, `[${receptionUid}] ${details}`, branch);
    void createCloudAuditLog(`RECEPTION_${action}`, `[${receptionUid}] ${details}`, branch).catch(() => {});
  };

  const canManageReceptionAccount = (targetBranch?: string): boolean => {
    if (currentRole === 'admin' || activePortal === 'super_admin') return true;
    if (currentRole === 'manager' || activePortal === 'manager') {
      if (!authenticatedManager) return true; // Super Admin previewing Manager portal
      if (!targetBranch) return true;
      return targetBranch === authenticatedManager.branch;
    }
    return false;
  };

  const createReceptionAccount: AppContextType['createReceptionAccount'] = async ({
    fullName,
    phone,
    email,
    branch,
    status = 'active',
    notes,
    staffMemberId,
    preferredUid
  }) => {
    const cleanBranch = authenticatedManager ? authenticatedManager.branch : branch.trim();
    if (!canManageReceptionAccount(cleanBranch)) {
      throw new Error('Only Managers (for their own branch) or Super Admin can create Reception staff accounts.');
    }
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2) throw new Error('Reception staff full name is required.');
    if (cleanPhone.length < 5) throw new Error('Valid phone number is required.');
    if (!cleanBranch) throw new Error('Please assign a hotel branch.');

    const existingUids = receptionAccounts.map(r => r.uid);
    const normalizedPreferred = preferredUid?.trim().toUpperCase();
    const canUsePreferred =
      normalizedPreferred &&
      isReceptionUidFormat(normalizedPreferred) &&
      !existingUids.some(u => u.toUpperCase() === normalizedPreferred);
    const uid = canUsePreferred ? normalizedPreferred : generateReceptionUid(cleanBranch, existingUids);
    const temporaryPassword = DEFAULT_ROLE_PASSWORD;
    const hashed = await hashPasswordPBKDF2(temporaryPassword, undefined, PBKDF2_ITERATIONS);
    const nowIso = new Date().toISOString();

    const newAccount: ReceptionAccount = {
      id: getUniqueId('rec'),
      uid,
      fullName: cleanName,
      phone: cleanPhone,
      email: email?.trim() || undefined,
      branch: cleanBranch,
      role: 'reception',
      status,
      staffMemberId: staffMemberId || undefined,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: authenticatedManager?.fullName || currentUser.name || 'Manager',
      createdByManagerUid: authenticatedManager?.uid,
      failedLoginAttempts: 0,
      lockedUntil: null,
      notes: notes?.trim() || undefined
    };

    setReceptionAccounts(prev => [newAccount, ...prev]);

    // Link or register inside branch staff directory cleanly without duplicates
    if (!staffMemberId) {
      setStaff(prev => {
        if (prev.some(s => s.id === uid)) return prev;
        const newStaffEntry: StaffMember = {
          id: uid,
          name: cleanName,
          role: 'Front Desk Receptionist',
          category: 'Receptionist',
          branch: cleanBranch,
          email: email?.trim() || `${uid.toLowerCase()}@m2hotels.com`,
          phone: cleanPhone,
          status: status === 'active' ? 'on_duty' : 'off_duty',
          rating: 5.0,
          accountNumber: 'PENDING-HR',
          bankName: 'Not Configured',
          accountName: cleanName,
          bvn: 'PROTECTED',
          nin: 'PROTECTED',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
          monthlySalary: 0,
          payrollStatus: 'pending'
        };
        return [newStaffEntry, ...prev];
      });
    }

    const cloudSynced = await syncReceptionAccountToCloud(newAccount, true);
    appendReceptionAudit(
      uid,
      cleanName,
      cleanBranch,
      'CREATED',
      `Provisioned Reception Staff account for ${cleanName} assigned to ${cleanBranch} (status: ${status}).`
    );
    appendReceptionAudit(
      uid,
      cleanName,
      cleanBranch,
      'CREDENTIAL_GENERATED',
      `Assigned default role password hashed with salted PBKDF2-SHA256.`
    );

    return { account: newAccount, temporaryPassword, cloudSynced };
  };

  const setReceptionAccountStatus: AppContextType['setReceptionAccountStatus'] = async (
    receptionUid,
    status,
    reason
  ) => {
    const target = receptionAccounts.find(r => r.uid === receptionUid);
    if (!target) return;
    if (!canManageReceptionAccount(target.branch)) {
      throw new Error('Unauthorized: cannot modify Reception staff in another branch.');
    }

    const updated: ReceptionAccount = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
      ...(status === 'active' ? { failedLoginAttempts: 0, lockedUntil: null } : {})
    };
    setReceptionAccounts(prev => prev.map(r => (r.uid === receptionUid ? updated : r)));
    setStaff(prev =>
      prev.map(s =>
        s.id === receptionUid || (target.staffMemberId && s.id === target.staffMemberId)
          ? { ...s, status: status === 'active' ? 'on_duty' : 'off_duty' }
          : s
      )
    );
    await syncReceptionAccountToCloud(updated, false);

    const action: ReceptionAuditAction =
      status === 'active' ? 'ACTIVATED' : status === 'suspended' ? 'SUSPENDED' : 'REVOKED';
    appendReceptionAudit(
      target.uid,
      target.fullName,
      target.branch,
      action,
      reason ? `${action} Reception account: ${reason}` : `${action} Reception account.`
    );
    if (status !== 'active' && authenticatedReception?.uid === receptionUid) {
      setAuthenticatedReception(null);
      setIsLoggedIn(false);
    }
  };

  const resetReceptionPassword: AppContextType['resetReceptionPassword'] = async (receptionUid) => {
    const target = receptionAccounts.find(r => r.uid === receptionUid);
    if (!target) return null;
    if (!canManageReceptionAccount(target.branch)) {
      throw new Error('Unauthorized: cannot reset Reception password for another branch.');
    }

    const temporaryPassword = DEFAULT_ROLE_PASSWORD;
    const hashed = await hashPasswordPBKDF2(temporaryPassword, undefined, PBKDF2_ITERATIONS);
    const updated: ReceptionAccount = {
      ...target,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      updatedAt: new Date().toISOString()
    };

    setReceptionAccounts(prev => prev.map(r => (r.uid === receptionUid ? updated : r)));
    const cloudSynced = await syncReceptionAccountToCloud(updated, false);
    appendReceptionAudit(
      target.uid,
      target.fullName,
      target.branch,
      'PASSWORD_RESET',
      `Password reset to default role password (PBKDF2-SHA256 hashed).`
    );
    return { account: updated, temporaryPassword, cloudSynced };
  };

  const authenticateReception: AppContextType['authenticateReception'] = async (uid, password) => {
    const cleanUid = uid.trim().toUpperCase();
    if (!cleanUid || !password) {
      return { ok: false, error: 'Please enter both your Reception UID and password.' };
    }
    const account = receptionAccounts.find(r => r.uid.toUpperCase() === cleanUid);
    if (!account) {
      return { ok: false, error: 'Invalid Reception UID or password.' };
    }

    if (account.status === 'revoked') {
      appendReceptionAudit(account.uid, account.fullName, account.branch, 'LOGIN_FAILED', 'Login blocked: account revoked.', account.fullName, 'reception');
      return { ok: false, error: 'This Reception account has been revoked. Contact your Branch Manager.' };
    }
    if (account.status === 'suspended') {
      appendReceptionAudit(account.uid, account.fullName, account.branch, 'LOGIN_FAILED', 'Login blocked: account suspended.', account.fullName, 'reception');
      return { ok: false, error: 'This Reception account is suspended. Contact your Branch Manager.' };
    }

    const lockState = checkAccountLockout(account);
    if (lockState.locked) {
      return {
        ok: false,
        error: `Account temporarily locked due to repeated failed attempts. Try again in ${lockState.remainingMinutes} min.`
      };
    }

    const verified = await verifyPasswordPBKDF2(
      password,
      account.passwordHash,
      account.passwordSalt,
      account.passwordIterations || PBKDF2_ITERATIONS
    );

    if (!verified) {
      const nextAttempts = (account.failedLoginAttempts || 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS;
      const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString() : null;
      const updated: ReceptionAccount = {
        ...account,
        failedLoginAttempts: nextAttempts,
        lockedUntil,
        updatedAt: new Date().toISOString()
      };
      setReceptionAccounts(prev => prev.map(r => (r.uid === account.uid ? updated : r)));
      appendReceptionAudit(
        account.uid,
        account.fullName,
        account.branch,
        shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
        shouldLock
          ? `Account locked for 15 minutes after ${nextAttempts} failed login attempts.`
          : `Failed login attempt (${nextAttempts}/${MAX_FAILED_LOGIN_ATTEMPTS}).`,
        account.fullName,
        'reception'
      );
      return {
        ok: false,
        error: shouldLock
          ? 'Too many failed attempts. Account locked for 15 minutes.'
          : 'Invalid Reception UID or password.'
      };
    }

    if (account.role !== 'reception') {
      return { ok: false, error: 'Unauthorized role configuration for this account.' };
    }

    const nowIso = new Date().toISOString();
    const updated: ReceptionAccount = {
      ...account,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: nowIso,
      updatedAt: nowIso
    };
    setReceptionAccounts(prev => prev.map(r => (r.uid === account.uid ? updated : r)));

    const session: ReceptionAuthSession = {
      uid: account.uid,
      fullName: account.fullName,
      phone: account.phone,
      email: account.email,
      branch: account.branch,
      role: 'reception',
      mustChangePassword: account.mustChangePassword,
      authenticatedAt: nowIso
    };

    if (account.mustChangePassword) {
      return { ok: true, mustChangePassword: true, session };
    }

    setAuthenticatedReception(session);
    setCurrentUser(prev => ({
      ...prev,
      id: account.uid,
      name: account.fullName,
      email: account.email || `${account.uid.toLowerCase()}@m2hotels.com`,
      phone: account.phone,
      role: 'reception',
      branch: account.branch
    }));
    setSelectedBranch(account.branch);
    setActivePortal('reception');
    setIsLoggedIn(true);
    appendReceptionAudit(
      account.uid,
      account.fullName,
      account.branch,
      'LOGIN_SUCCESS',
      `Reception staff authenticated into isolated branch "${account.branch}".`,
      account.fullName,
      'reception'
    );
    return { ok: true, mustChangePassword: false, session };
  };

  const changeReceptionPassword: AppContextType['changeReceptionPassword'] = async (
    receptionUid,
    currentPassword,
    newPassword,
    completeLogin = false
  ) => {
    const cleanUid = receptionUid.trim().toUpperCase();
    const account = receptionAccounts.find(r => r.uid.toUpperCase() === cleanUid);
    if (!account) return { ok: false, error: 'Reception account not found.' };

    const validCurrent = await verifyPasswordPBKDF2(
      currentPassword,
      account.passwordHash,
      account.passwordSalt,
      account.passwordIterations || PBKDF2_ITERATIONS
    );
    if (!validCurrent) {
      return { ok: false, error: 'Current / temporary password is incorrect.' };
    }

    if (currentPassword === newPassword) {
      return { ok: false, error: 'New password must be different from your temporary password.' };
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { ok: false, error: strength.errors.join('. ') };
    }

    const hashed = await hashPasswordPBKDF2(newPassword, undefined, PBKDF2_ITERATIONS);
    const nowIso = new Date().toISOString();
    const updated: ReceptionAccount = {
      ...account,
      passwordHash: hashed.hash,
      passwordSalt: hashed.salt,
      passwordAlgo: hashed.algo,
      passwordIterations: hashed.iterations,
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: completeLogin ? nowIso : account.lastLoginAt,
      updatedAt: nowIso
    };
    setReceptionAccounts(prev => prev.map(r => (r.uid === account.uid ? updated : r)));
    await syncReceptionAccountToCloud(updated, false);

    appendReceptionAudit(
      account.uid,
      account.fullName,
      account.branch,
      'PASSWORD_CHANGED',
      `Reception staff changed password and cleared mandatory first-login reset flag.`,
      account.fullName,
      'reception'
    );

    if (completeLogin) {
      const session: ReceptionAuthSession = {
        uid: account.uid,
        fullName: account.fullName,
        phone: account.phone,
        email: account.email,
        branch: account.branch,
        role: 'reception',
        mustChangePassword: false,
        authenticatedAt: nowIso
      };
      setAuthenticatedReception(session);
      setCurrentUser(prev => ({
        ...prev,
        id: account.uid,
        name: account.fullName,
        email: account.email || `${account.uid.toLowerCase()}@m2hotels.com`,
        phone: account.phone,
        role: 'reception',
        branch: account.branch
      }));
      setSelectedBranch(account.branch);
      setActivePortal('reception');
      setIsLoggedIn(true);
    } else if (authenticatedReception?.uid === account.uid) {
      setAuthenticatedReception(prev => (prev ? { ...prev, mustChangePassword: false } : null));
    }

    return { ok: true };
  };

  const logoutReceptionSession = () => {
    setAuthenticatedReception(null);
    setIsLoggedIn(false);
  };

  const recordStaffAttendance = (
    staffId: string,
    status: StaffAttendanceRecord['status'],
    checkOut = false
  ) => {
    const member = staff.find(s => s.id === staffId);
    if (!member) return;
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);

    setStaffAttendance(prev => {
      const existingIdx = prev.findIndex(r => r.staffId === staffId && r.date === today);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          status,
          ...(checkOut ? { checkOutTime: nowTime } : {})
        };
        return next;
      }
      const created: StaffAttendanceRecord = {
        id: getUniqueId('att'),
        staffId: member.id,
        staffName: member.name,
        branch: member.branch,
        date: today,
        checkInTime: nowTime,
        status,
        recordedBy: currentUser.name
      };
      return [created, ...prev];
    });

    setStaff(prev =>
      prev.map(s =>
        s.id === staffId
          ? {
              ...s,
              status:
                status === 'on_leave'
                  ? 'on_leave'
                  : status === 'absent' || checkOut
                  ? 'off_duty'
                  : 'on_duty'
            }
          : s
      )
    );
    addAuditLog('STAFF_ATTENDANCE_RECORDED', `Recorded ${status}${checkOut ? ' (checked out)' : ''} for ${member.name}`, member.branch);
  };

  const staffCheckIn = (
    staffId: string,
    note?: string,
    method: 'self' | 'reception' | 'manager' = 'reception'
  ): { ok: boolean; error?: string; record?: StaffAttendanceRecord } => {
    const member = staff.find(s => s.id === staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const nowTime = now.toTimeString().slice(0, 5);
    const nowIso = now.toISOString();

    const activeToday = staffAttendance.find(
      r => r.staffId === staffId && r.date === today && !r.checkOutTime
    );
    if (activeToday) {
      return { ok: false, error: `${member.name} is already checked in today at ${activeToday.checkInTime}.` };
    }

    const minutesOfDay = now.getHours() * 60 + now.getMinutes();
    const isLate = minutesOfDay > 8 * 60 + 30; // after 08:30 AM
    const status: StaffAttendanceRecord['status'] = isLate ? 'late' : 'present';

    const record: StaffAttendanceRecord = {
      id: getUniqueId('att'),
      staffId: member.id,
      staffName: member.name,
      staffRole: member.role,
      staffCategory: member.category,
      branch: member.branch,
      date: today,
      checkInTime: nowTime,
      checkInIso: nowIso,
      status,
      recordedBy: currentUser.name,
      notes: note?.trim() || undefined,
      method
    };

    setStaffAttendance(prev => [record, ...prev]);
    setStaff(prev => prev.map(s => (s.id === staffId ? { ...s, status: 'on_duty' } : s)));
    addAuditLog(
      'STAFF_CHECK_IN',
      `${member.name} (${member.category}) checked in at ${nowTime} [${status.toUpperCase()}]`,
      member.branch
    );
    setNotifications(prev => [
      {
        id: getUniqueId('notif'),
        title: `Staff Check-In: ${member.name}`,
        message: `${member.name} (${member.category}) checked in at ${nowTime} (${status === 'late' ? 'Late' : 'On time'}).`,
        timestamp: nowTime,
        read: false,
        type: 'system',
        branch: member.branch
      },
      ...prev
    ]);
    return { ok: true, record };
  };

  const staffCheckOut = (
    staffId: string,
    note?: string,
    method: 'self' | 'reception' | 'manager' = 'reception'
  ): { ok: boolean; error?: string; record?: StaffAttendanceRecord } => {
    const member = staff.find(s => s.id === staffId);
    if (!member) return { ok: false, error: 'Staff member not found.' };
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const nowTime = now.toTimeString().slice(0, 5);
    const nowIso = now.toISOString();

    const openIdx = staffAttendance.findIndex(
      r => r.staffId === staffId && r.date === today && !r.checkOutTime
    );
    if (openIdx < 0) {
      return { ok: false, error: `${member.name} has no active check-in to close today.` };
    }

    const existing = staffAttendance[openIdx];
    let totalMinutes = 0;
    if (existing.checkInIso) {
      totalMinutes = Math.max(1, Math.round((now.getTime() - new Date(existing.checkInIso).getTime()) / 60000));
    } else {
      const [inH, inM] = existing.checkInTime.split(':').map(Number);
      totalMinutes = Math.max(1, now.getHours() * 60 + now.getMinutes() - ((inH || 0) * 60 + (inM || 0)));
    }

    const updatedRecord: StaffAttendanceRecord = {
      ...existing,
      checkOutTime: nowTime,
      checkOutIso: nowIso,
      totalMinutes,
      notes: note?.trim() ? [existing.notes, note.trim()].filter(Boolean).join(' • ') : existing.notes,
      method
    };

    setStaffAttendance(prev => prev.map((r, i) => (i === openIdx ? updatedRecord : r)));
    setStaff(prev => prev.map(s => (s.id === staffId ? { ...s, status: 'off_duty' } : s)));
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    addAuditLog(
      'STAFF_CHECK_OUT',
      `${member.name} checked out at ${nowTime} (Worked ${hrs}h ${mins}m)`,
      member.branch
    );
    return { ok: true, record: updatedRecord };
  };

  const upsertRosterEntry = (
    entry: Omit<StaffRosterEntry, 'id' | 'updatedAt' | 'status'> & {
      id?: string;
      status?: 'draft' | 'published';
    }
  ): StaffRosterEntry => {
    const targetBranch = enforceWriteBranch(entry.branch);
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const existing = entry.id ? staffRosters.find(r => r.id === entry.id) : undefined;
    const saved: StaffRosterEntry = {
      id: existing?.id || getUniqueId('ros'),
      branch: targetBranch,
      staffId: entry.staffId,
      staffName: entry.staffName.trim(),
      phone: entry.phone.trim(),
      category: entry.category.trim() || 'General Staff',
      role: entry.role?.trim() || entry.category.trim() || 'Staff',
      shiftLabel: entry.shiftLabel.trim() || 'Morning Shift',
      startTime: entry.startTime || '08:00',
      endTime: entry.endTime || '16:00',
      workingDays: entry.workingDays,
      notes: entry.notes?.trim() || undefined,
      status: entry.status || existing?.status || 'draft',
      postedAt: existing?.postedAt,
      postedBy: existing?.postedBy,
      updatedAt: nowStamp
    };
    setStaffRosters(prev => {
      const idx = prev.findIndex(r => r.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
    addAuditLog(
      existing ? 'STAFF_ROSTER_UPDATED' : 'STAFF_ROSTER_CREATED',
      `${existing ? 'Updated' : 'Added'} weekly roster for ${saved.staffName} (${saved.workingDays.join(', ')})`,
      targetBranch
    );
    return saved;
  };

  const deleteRosterEntry = (entryId: string) => {
    const target = staffRosters.find(r => r.id === entryId);
    setStaffRosters(prev => prev.filter(r => r.id !== entryId));
    if (target) {
      addAuditLog('STAFF_ROSTER_DELETED', `Removed roster entry for ${target.staffName}`, target.branch);
    }
  };

  const postRosterToReception = (branchName?: string): { count: number; branch: string } => {
    const targetBranch = enforceWriteBranch(branchName);
    const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    let postedCount = 0;
    setStaffRosters(prev =>
      prev.map(r => {
        if (r.branch === targetBranch) {
          postedCount += 1;
          return {
            ...r,
            status: 'published',
            postedAt: nowStamp,
            postedBy: currentUser.name,
            updatedAt: nowStamp
          };
        }
        return r;
      })
    );
    if (postedCount > 0) {
      setNotifications(prev => [
        {
          id: getUniqueId('notif'),
          title: 'Weekly Staff Roster Posted',
          message: `${currentUser.name} posted the updated weekly roster (${postedCount} staff entries) to Reception for ${targetBranch}.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
          type: 'system',
          branch: targetBranch
        },
        ...prev
      ]);
      addAuditLog(
        'STAFF_ROSTER_POSTED',
        `Posted weekly roster (${postedCount} entries) to Reception`,
        targetBranch
      );
    }
    return { count: postedCount, branch: targetBranch };
  };

  // Modular Export Center
  const toggleModuleFreeze = (moduleId: string) => {
    setExportModules(prev => prev.map(m => {
      if (m.id === moduleId) {
        const nextStatus = m.status === 'frozen' ? 'active' : 'frozen';
        return { ...m, status: nextStatus };
      }
      return m;
    }));
    addAuditLog('MODULE_STATUS_CHANGE', `Toggled freeze state for module ${moduleId}`);
  };

  const upgradeModule = (moduleId: string) => {
    setExportModules(prev => prev.map(m => {
      if (m.id === moduleId) {
        const parts = m.version.replace('v', '').split('.');
        const newPatch = parseInt(parts[2] || '0') + 1;
        const newVer = `v${parts[0]}.${parts[1]}.${newPatch}`;
        return {
          ...m,
          version: newVer,
          lastBackup: new Date().toISOString().replace('T', ' ').substring(0, 16),
          status: 'active'
        };
      }
      return m;
    }));
    addAuditLog('MODULE_UPGRADE', `Upgraded module ${moduleId} to latest security build`);
  };

  const backupModuleZip = (moduleId: string) => {
    const target = exportModules.find(m => m.id === moduleId);
    if (!target) return;
    triggerExport(`${target.name} ZIP Package`, 'zip', {
      module: target,
      exportTimestamp: new Date().toISOString(),
      checksum: `SHA256-${Math.random().toString(36).substring(2, 15)}`
    });
  };

  const backupAllModulesZip = () => {
    triggerExport('M2 Global Hotel Enterprise Core Bundle', 'zip', {
      modules: exportModules,
      liveModules,
      branches,
      roomsCount: rooms.length,
      staffCount: staff.length,
      timestamp: new Date().toISOString()
    });
  };

  // Super Admin Live Modules Governance Hub
  const appendModuleAudit = (
    moduleId: string,
    moduleName: string,
    action: LiveModuleAuditEntry['action'],
    summary: string,
    previousVersion?: string,
    nextVersion?: string
  ) => {
    const entry: LiveModuleAuditEntry = {
      id: `modlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      moduleId,
      moduleName,
      action,
      summary,
      previousVersion,
      nextVersion,
      performedBy: currentUser.name || 'Super Admin',
      timestamp: formatModuleTimestamp()
    };
    setModuleAuditLogs(prev => [entry, ...prev].slice(0, 300));
    addAuditLog(`MODULE_${action.toUpperCase()}`, `${moduleName}: ${summary}`);
  };

  const toggleLiveModuleFreeze = (moduleId: string, reason?: string) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.protected) return m;
      const nextStatus: LiveModuleStatus = m.status === 'frozen' ? 'active' : 'frozen';
      appendModuleAudit(
        m.id,
        m.name,
        nextStatus === 'frozen' ? 'freeze' : 'unfreeze',
        nextStatus === 'frozen'
          ? `Frozen live module${reason ? ` — ${reason}` : ''}`
          : 'Unfroze and restored live module access',
        m.version,
        m.version
      );
      return {
        ...m,
        status: nextStatus,
        maintenanceNote: nextStatus === 'frozen' ? (reason?.trim() || m.maintenanceNote) : undefined,
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const setLiveModuleStatus = (moduleId: string, status: LiveModuleStatus, note?: string) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId || (m.protected && status !== 'active')) return m;
      appendModuleAudit(
        m.id,
        m.name,
        status === 'frozen' ? 'freeze' : status === 'maintenance' ? 'maintenance' : status === 'active' ? 'unfreeze' : 'update',
        `Changed module status from ${m.status} to ${status}${note ? ` — ${note}` : ''}`,
        m.version,
        m.version
      );
      return {
        ...m,
        status,
        maintenanceNote: status === 'active' ? undefined : (note?.trim() ?? m.maintenanceNote),
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const toggleLiveModuleVisibility = (moduleId: string) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.protected) return m;
      const nextVisible = !m.visibleInNav;
      appendModuleAudit(
        m.id,
        m.name,
        'visibility',
        nextVisible ? 'Shown module in portal navigation menus' : 'Hidden module from portal navigation menus',
        m.version,
        m.version
      );
      return {
        ...m,
        visibleInNav: nextVisible,
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const updateLiveModule = (
    moduleId: string,
    patch: Partial<Pick<LiveModuleConfig, 'name' | 'description' | 'version' | 'category' | 'targetPortals' | 'endpoint' | 'releaseNotes' | 'maintenanceNote' | 'visibleInNav'>>
  ) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId) return m;
      const nextVersion = patch.version?.trim() || m.version;
      const nextName = patch.name?.trim() || m.name;
      appendModuleAudit(
        m.id,
        nextName,
        'update',
        `Updated module details${patch.releaseNotes ? ` — ${patch.releaseNotes}` : ''}`,
        m.version,
        nextVersion
      );
      return {
        ...m,
        ...patch,
        name: nextName,
        version: nextVersion,
        targetPortals: patch.targetPortals && patch.targetPortals.length > 0 ? patch.targetPortals : m.targetPortals,
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const upgradeLiveModule = (moduleId: string, bumpType: 'patch' | 'minor' | 'major', releaseNotes?: string) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId) return m;
      const nextVersion = bumpSemver(m.version, bumpType);
      appendModuleAudit(
        m.id,
        m.name,
        'upgrade',
        `Upgraded (${bumpType}) from ${m.version} to ${nextVersion}${releaseNotes ? ` — ${releaseNotes}` : ''}`,
        m.version,
        nextVersion
      );
      return {
        ...m,
        version: nextVersion,
        status: 'active',
        maintenanceNote: undefined,
        releaseNotes: releaseNotes?.trim() || `Upgraded (${bumpType}) to ${nextVersion}.`,
        upgradeCount: m.upgradeCount + 1,
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const replaceLiveModule = (
    moduleId: string,
    replacement: { name: string; code: string; version: string; endpoint: string; description: string; reason: string }
  ) => {
    setLiveModules(prev => prev.map(m => {
      if (m.id !== moduleId) return m;
      const prevIdentity = `${m.name} (${m.code} · ${m.version})`;
      const nextName = replacement.name.trim() || m.name;
      const nextCode = replacement.code.trim().toUpperCase().replace(/\s+/g, '_') || m.code;
      const nextVersion = replacement.version.trim() || bumpSemver(m.version, 'major');
      const nextEndpoint = replacement.endpoint.trim() || m.endpoint;
      const nextDesc = replacement.description.trim() || m.description;
      appendModuleAudit(
        m.id,
        nextName,
        'replace',
        `Replaced ${prevIdentity} with ${nextName} (${nextCode} · ${nextVersion}) — ${replacement.reason.trim() || 'Super Admin module replacement'}`,
        m.version,
        nextVersion
      );
      return {
        ...m,
        name: nextName,
        code: nextCode,
        version: nextVersion,
        endpoint: nextEndpoint,
        description: nextDesc,
        replacedFrom: prevIdentity,
        releaseNotes: replacement.reason.trim() || `Replaced ${prevIdentity}.`,
        status: 'active',
        maintenanceNote: undefined,
        replaceCount: m.replaceCount + 1,
        lastUpdated: formatModuleTimestamp(),
        updatedBy: currentUser.name || 'Super Admin'
      };
    }));
  };

  const addLiveModule = (mod: {
    name: string;
    code: string;
    description: string;
    version: string;
    category: LiveModuleCategory;
    targetPortals: PortalType[];
    routeTab: string;
    endpoint: string;
  }): LiveModuleConfig => {
    const cleanId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newMod: LiveModuleConfig = {
      id: cleanId,
      code: mod.code.trim().toUpperCase().replace(/\s+/g, '_') || `M2_CUSTOM_${Date.now().toString().slice(-4)}`,
      name: mod.name.trim(),
      description: mod.description.trim() || 'Custom registered live module.',
      version: mod.version.trim() || 'v1.0.0',
      category: mod.category,
      status: 'active',
      visibleInNav: true,
      targetPortals: mod.targetPortals.length > 0 ? mod.targetPortals : ['super_admin'],
      routeTab: mod.routeTab.trim() || cleanId,
      endpoint: mod.endpoint.trim() || 'CustomModuleHandler',
      isCustom: true,
      upgradeCount: 0,
      replaceCount: 0,
      lastUpdated: formatModuleTimestamp(),
      updatedBy: currentUser.name || 'Super Admin'
    };
    setLiveModules(prev => [newMod, ...prev]);
    appendModuleAudit(newMod.id, newMod.name, 'create', `Registered new live module ${newMod.code} (${newMod.version})`, undefined, newMod.version);
    return newMod;
  };

  const deleteLiveModule = (moduleId: string) => {
    const target = liveModules.find(m => m.id === moduleId);
    if (!target || !target.isCustom) return;
    setLiveModules(prev => prev.filter(m => m.id !== moduleId));
    appendModuleAudit(target.id, target.name, 'delete', `Removed custom module ${target.code}`, target.version, undefined);
  };

  const resetLiveModule = (moduleId: string) => {
    const factory = INITIAL_LIVE_MODULES.find(m => m.id === moduleId);
    if (!factory) return;
    setLiveModules(prev => prev.map(m => (m.id === moduleId ? { ...factory, lastUpdated: formatModuleTimestamp(), updatedBy: currentUser.name || 'Super Admin' } : m)));
    appendModuleAudit(factory.id, factory.name, 'reset', 'Reset module configuration to factory defaults', undefined, factory.version);
  };

  const resetAllLiveModules = () => {
    const now = formatModuleTimestamp();
    setLiveModules(INITIAL_LIVE_MODULES.map(m => ({ ...m, lastUpdated: now, updatedBy: currentUser.name || 'Super Admin' })));
    appendModuleAudit('all', 'All Live Modules', 'reset', 'Reset entire module registry to factory defaults');
  };

  const getLiveModuleForTab = (tab: string): LiveModuleConfig | undefined => {
    const moduleId = resolveModuleIdForTab(tab);
    if (!moduleId) return undefined;
    return liveModules.find(m => m.id === moduleId);
  };

  // Cloud Restore Points
  const createRestorePoint = (name: string) => {
    const newPoint: RestorePoint = {
      id: `snap-${Date.now().toString().slice(-4)}`,
      name,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      size: `${(Math.random() * 20 + 140).toFixed(1)} MB`,
      createdBy: `${currentUser.name} (${currentRole.toUpperCase()})`
    };
    setRestorePoints(prev => [newPoint, ...prev]);
    addAuditLog('RESTORE_POINT_CREATED', `Created Cloud Restore Point: ${name}`);
  };

  const restoreToSnapshot = (id: string) => {
    const point = restorePoints.find(p => p.id === id);
    if (!point) return;
    setRooms(
      ensureTenImagesPerRoom(
        seedTwentyRoomsPerHotel(branches, INITIAL_ROOMS),
        branches
      )
    );
    setBookings(INITIAL_BOOKINGS);
    setPayments(INITIAL_PAYMENTS);
    setStaff(INITIAL_STAFF);
    addAuditLog('SYSTEM_RESTORE_APPLIED', `Restored entire multi-branch system state to snapshot ${point.name}`);
  };

  // Support & Omni-Media Chat (WhatsApp Grade)
  const sendRichChatMessage = (params: {
    content: string;
    recipientRole: UserRole;
    recipientId?: string;
    recipientName?: string;
    branch?: string;
    channel?: string;
    broadcastTarget?: string;
    type?: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note' | 'contact' | 'call';
    messageType?: string;
    mediaUrl?: string;
    attachmentUrl?: string;
    attachmentType?: 'image' | 'receipt' | 'document';
    bookingId?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
    replyTo?: { id: string; senderName: string; content: string; type?: string };
    locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
    contactData?: { name: string; role: string; phone: string; branch: string };
    callData?: { type: 'voice' | 'video'; duration?: string; status: 'missed' | 'completed' | 'declined' };
  }) => {
    // Enforce Rule: Super Admin CANNOT send messages to guest terminals
    let safeRecipientRole = params.recipientRole;
    let safeRecipientId = params.recipientId;
    let safeRecipientName = params.recipientName;

    if (currentRole === 'admin' && (safeRecipientRole === 'guest' || safeRecipientId === 'guest-1')) {
      safeRecipientRole = 'reception';
      safeRecipientId = 'reception-all';
      safeRecipientName = 'Reception Front Desk (Branch HQ)';
      addAuditLog('SECURITY_POLICY_ENFORCED', 'Super Admin message to guest was blocked. Admin communications are strictly routed to Front Desk Reception desks.');
    }

    const msgId = getUniqueId('msg');
    const assignedBranch = params.branch || (currentRole === 'admin' && params.broadcastTarget === 'all' ? 'All Branches' : selectedBranch);

    const newMsg: ChatMessage = {
      id: msgId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentRole,
      senderAvatar: currentUser.avatar,
      recipientId: safeRecipientId || (safeRecipientRole === 'guest' ? 'guest-1' : safeRecipientRole === 'reception' ? 'reception-1' : 'admin-1'),
      recipientRole: safeRecipientRole,
      recipientName: safeRecipientName || (safeRecipientRole === 'guest' ? 'In-House Guest' : safeRecipientRole === 'reception' ? 'Front Desk Staff' : 'Super Admin HQ'),
      branch: assignedBranch,
      channel: params.channel || (currentRole === 'admin' ? 'broadcast' : currentRole === 'guest' ? 'guest' : 'reception'),
      broadcastTarget: params.broadcastTarget || (currentRole === 'admin' ? 'all' : undefined),
      content: params.content,
      text: params.content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: (params.type || params.messageType || 'text') as any,
      messageType: params.messageType || params.type || 'text',
      mediaUrl: params.mediaUrl,
      attachmentUrl: params.attachmentUrl || params.mediaUrl,
      attachmentType: params.attachmentType,
      bookingId: params.bookingId,
      fileName: params.fileName,
      fileSize: params.fileSize,
      voiceNoteDuration: params.voiceNoteDuration,
      receiptData: params.receiptData,
      replyTo: params.replyTo,
      locationData: params.locationData,
      contactData: params.contactData,
      callData: params.callData,
      status: 'sent',
      read: false,
      lastSeen: 'Just now'
    };

    setChatMessages(prev => [...prev, newMsg]);
    chatAudio.playSent();
    realTimeSync.broadcastMessage(newMsg);
    addAuditLog('CHAT_MESSAGE_SENT', `Sent ${params.type || 'text'} message to ${safeRecipientName || safeRecipientRole}`);

    // Real-time Delivery Progression: 'delivered' (double tick) after 350ms
    setTimeout(() => {
      setChatMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'delivered' } : m));
      realTimeSync.broadcastStatusUpdate(msgId, 'delivered', false);
    }, 350);

    // Real-time Read Receipt Progression: 'read' (double blue tick) after 950ms
    setTimeout(() => {
      setChatMessages(prev => prev.map(m => m.id === msgId ? { ...m, status: 'read', read: true } : m));
      realTimeSync.broadcastStatusUpdate(msgId, 'read', true);
      chatAudio.playReadReceipt();
    }, 950);

    const textLower = (params.content || '').toLowerCase();

    // ----------------------------------------------------------------------------------
    // RULE OF MASSES REAL-TIME RESPONSE MATRIX:
    // ----------------------------------------------------------------------------------

    // CASE 1: Super Admin -> Reception Staff (Global Broadcast or Single Branch)
    if (currentRole === 'admin' && safeRecipientRole === 'reception') {
      const isGlobal = params.broadcastTarget === 'all' || params.channel === 'broadcast' || !params.branch || params.branch === 'All Branches';
      const targetBranchName = isGlobal ? 'M2 Grand Victoria (Lagos Island)' : (params.branch || 'M2 Grand Victoria');
      const typingKey = isGlobal ? 'broadcast' : (params.branch || 'admin');

      // Staff responder details based on branch
      let staffName = 'Chioma Adebayo';
      let staffRole = 'Front Desk Manager - Lagos VI';
      let avatar = 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80';

      if (targetBranchName.includes('Abuja')) {
        staffName = 'Emeka Okafor';
        staffRole = 'Front Desk Supervisor - Abuja';
        avatar = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80';
      } else if (targetBranchName.includes('Ikeja')) {
        staffName = 'Blessing Nnamdi';
        staffRole = 'Front Desk Lead - Ikeja GRA';
        avatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';
      }

      // Show typing indicator after 550ms
      setTimeout(() => {
        const typingData = {
          isTyping: true,
          senderName: staffName,
          senderRole: staffRole,
          avatar,
          channel: isGlobal ? 'broadcast' : 'admin'
        };
        setTypingStatus(prev => ({ ...prev, [typingKey]: typingData }));
        realTimeSync.broadcastTypingStart({ channelKey: typingKey, ...typingData, branch: targetBranchName });
      }, 550);

      // Submit front desk acknowledgement response after 1850ms
      setTimeout(() => {
        setTypingStatus(prev => ({ ...prev, [typingKey]: undefined }));
        realTimeSync.broadcastTypingStop(typingKey);

        let replyContent = `Directive acknowledged by Front Desk at ${targetBranchName}. Our shift team has briefed all on-duty personnel and updated the terminal registers.`;

        if (textLower.includes('night audit') || textLower.includes('reconciliation') || textLower.includes('folio')) {
          replyContent = `Front Desk Audit Report (${targetBranchName}): Daily credit card folio reconciliations and POS terminal settlements are in progress. Cash drawer balanced with zero discrepancies.`;
        } else if (textLower.includes('vip') || textLower.includes('presidential') || textLower.includes('diplomatic') || textLower.includes('delegation')) {
          replyContent = `Front Desk Protocol (${targetBranchName}): VIP arrival protocol activated! Penthouse master RFID smart pass issued, private elevator key assigned, and security detail briefed.`;
        } else if (textLower.includes('rate') || textLower.includes('yield') || textLower.includes('occupancy') || textLower.includes('+15%')) {
          replyContent = `Revenue Update (${targetBranchName}): Dynamic rate strategy applied. +15% yield rate enabled across walk-in reservations and phone bookings.`;
        } else if (textLower.includes('housekeeping') || textLower.includes('sanitation') || textLower.includes('hvac')) {
          replyContent = `Maintenance & Housekeeping (${targetBranchName}): HVAC allergen filter upgrades and floor sanitization sweep confirmed on schedule.`;
        }

        const replyMsg: ChatMessage = {
          id: getUniqueId('msg'),
          senderId: 'reception-1',
          senderName: `${staffName} (${staffRole})`,
          senderRole: 'reception',
          senderAvatar: avatar,
          recipientId: currentUser.id,
          recipientRole: 'admin',
          recipientName: currentUser.name,
          branch: targetBranchName,
          channel: isGlobal ? 'broadcast' : 'admin',
          broadcastTarget: isGlobal ? 'all' : undefined,
          content: replyContent,
          text: replyContent,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          status: 'read',
          read: true,
          lastSeen: 'Online'
        };

        setChatMessages(prev => [...prev, replyMsg]);
        realTimeSync.broadcastMessage(replyMsg);
        chatAudio.playReceived();

        const notif: NotificationItem = {
          id: getUniqueId('notif'),
          title: `Branch Directive Acknowledged`,
          message: `${staffName} (${targetBranchName}) acknowledged your message.`,
          timestamp: 'Just now',
          type: 'system',
          read: false,
          branch: targetBranchName
        };
        setNotifications(prev => [notif, ...prev]);
      }, 1850);
    }

    // CASE 2: Reception -> Super Admin (Admin Direct Uplink)
    else if (currentRole === 'reception' && safeRecipientRole === 'admin') {
      const typingKey = 'admin_direct';

      setTimeout(() => {
        const typingData = {
          isTyping: true,
          senderName: 'Super Admin HQ Operations',
          senderRole: 'Managing Director HQ',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
          channel: 'admin'
        };
        setTypingStatus(prev => ({ ...prev, [typingKey]: typingData }));
        realTimeSync.broadcastTypingStart({ channelKey: typingKey, ...typingData, branch: selectedBranch });
      }, 500);

      setTimeout(() => {
        setTypingStatus(prev => ({ ...prev, [typingKey]: undefined }));
        realTimeSync.broadcastTypingStop(typingKey);

        let replyContent = 'SUPER ADMIN HQ: Escalation received and recorded in executive operational register. Proceed with standard front desk procedures.';

        if (textLower.includes('shift handover') || textLower.includes('shift log') || textLower.includes('handoff')) {
          replyContent = 'SUPER ADMIN HQ: Morning shift handover verified and reconciled with corporate cash telemetry. Excellent execution.';
        } else if (textLower.includes('cash float') || textLower.includes('finance') || textLower.includes('replenishment')) {
          replyContent = 'SUPER ADMIN HQ: Cash float replenishment of NGN 500,000 APPROVED. Finance voucher #APV-M2-2026 logged to central treasury.';
        } else if (textLower.includes('vip') || textLower.includes('dignitary')) {
          replyContent = 'SUPER ADMIN HQ: VIP arrival acknowledged. Corporate guest relations manager has been notified to present welcome basket.';
        } else if (textLower.includes('maintenance') || textLower.includes('generator') || textLower.includes('water')) {
          replyContent = 'SUPER ADMIN HQ: Facilities telemetry logged. Facility engineering team certified for scheduled maintenance.';
        }

        const replyMsg: ChatMessage = {
          id: getUniqueId('msg'),
          senderId: 'admin-1',
          senderName: 'Super Admin HQ Operations',
          senderRole: 'admin',
          senderAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
          recipientId: currentUser.id,
          recipientRole: 'reception',
          recipientName: currentUser.name,
          branch: selectedBranch,
          channel: 'admin',
          content: replyContent,
          text: replyContent,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          status: 'read',
          read: true,
          lastSeen: 'Online'
        };

        setChatMessages(prev => [...prev, replyMsg]);
        realTimeSync.broadcastMessage(replyMsg);
        chatAudio.playReceived();

        const notif: NotificationItem = {
          id: getUniqueId('notif'),
          title: 'Super Admin HQ Direct Response',
          message: 'Executive response received from Super Admin Operations.',
          timestamp: 'Just now',
          type: 'system',
          read: false
        };
        setNotifications(prev => [notif, ...prev]);
      }, 1750);
    }

    // CASE 3: Guest -> Reception (Guest Support & Concierge Channel)
    else if (currentRole === 'guest' && safeRecipientRole === 'reception') {
      const branchName = currentUser.branch || 'M2 Grand Victoria (Lagos Island)';
      const guestRoom = currentUser.roomNumber || '101';
      const typingKey = 'guest_direct';

      setTimeout(() => {
        const typingData = {
          isTyping: true,
          senderName: 'Chioma Adebayo (Front Desk)',
          senderRole: 'Front Desk Concierge',
          avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
          channel: 'guest'
        };
        setTypingStatus(prev => ({ ...prev, [typingKey]: typingData }));
        realTimeSync.broadcastTypingStart({ channelKey: typingKey, ...typingData, branch: branchName });
      }, 450);

      setTimeout(() => {
        setTypingStatus(prev => ({ ...prev, [typingKey]: undefined }));
        realTimeSync.broadcastTypingStop(typingKey);

        let replyContent = `Good day Mr. ${currentUser.name.split(' ')[1] || 'Hayes'}! Front Desk Concierge here. We have received your request for Suite ${guestRoom} and our staff is attending to it immediately.`;

        if (textLower.includes('towel') || textLower.includes('pillow') || textLower.includes('linen') || textLower.includes('blanket') || textLower.includes('soap')) {
          replyContent = `Housekeeping Dispatched: Fresh Egyptian cotton towels and extra amenities are on their way to Suite ${guestRoom} now.`;
        } else if (textLower.includes('food') || textLower.includes('dining') || textLower.includes('jollof') || textLower.includes('steak') || textLower.includes('soup') || textLower.includes('breakfast') || textLower.includes('menu')) {
          replyContent = `Dining Order Acknowledged: Executive Chef Marcus has confirmed your order. Room dining staff will deliver it to Suite ${guestRoom} shortly.`;
        } else if (textLower.includes('late checkout') || textLower.includes('checkout') || textLower.includes('check out') || textLower.includes('extend')) {
          replyContent = `Late Checkout Confirmed: We are pleased to approve complimentary late checkout for Suite ${guestRoom} until 2:00 PM with our compliments!`;
        } else if (textLower.includes('luggage') || textLower.includes('porter') || textLower.includes('bags') || textLower.includes('car') || textLower.includes('taxi') || textLower.includes('airport')) {
          replyContent = `Concierge Assistance: Our luggage porter and chauffeur desk have been notified to assist you at Suite ${guestRoom} right away.`;
        } else if (textLower.includes('key') || textLower.includes('card') || textLower.includes('lock') || textLower.includes('door')) {
          replyContent = `RFID Smart Pass: A freshly encoded master keycard has been prepared and our duty supervisor is delivering it to Suite ${guestRoom}.`;
        } else if (textLower.includes('wifi') || textLower.includes('wi-fi') || textLower.includes('internet') || textLower.includes('password')) {
          replyContent = `High-Speed Wi-Fi: Connect to 'M2-VIP-GUEST' with code M2ROYAL2026 for unthrottled 500Mbps fiber internet in Suite ${guestRoom}.`;
        }

        const replyMsg: ChatMessage = {
          id: getUniqueId('msg'),
          senderId: 'reception-1',
          senderName: 'Chioma Adebayo (Front Desk)',
          senderRole: 'reception',
          senderAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
          recipientId: currentUser.id,
          recipientRole: 'guest',
          recipientName: currentUser.name,
          branch: branchName,
          channel: 'guest',
          content: replyContent,
          text: replyContent,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          status: 'read',
          read: true,
          lastSeen: 'Online'
        };

        setChatMessages(prev => [...prev, replyMsg]);
        realTimeSync.broadcastMessage(replyMsg);
        chatAudio.playReceived();

        const notif: NotificationItem = {
          id: getUniqueId('notif'),
          title: 'Front Desk Response Received',
          message: `Front Desk responded to your inquiry regarding Suite ${guestRoom}.`,
          timestamp: 'Just now',
          type: 'system',
          read: false,
          branch: branchName
        };
        setNotifications(prev => [notif, ...prev]);
      }, 1650);
    }

    // CASE 4: Reception -> Guest (Front Desk to In-House Guest)
    else if (currentRole === 'reception' && safeRecipientRole === 'guest') {
      const typingKey = 'guest_direct';

      setTimeout(() => {
        const typingData = {
          isTyping: true,
          senderName: safeRecipientName || 'Alexander Hayes',
          senderRole: 'In-House Guest (Suite 101)',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          channel: 'guest'
        };
        setTypingStatus(prev => ({ ...prev, [typingKey]: typingData }));
        realTimeSync.broadcastTypingStart({ channelKey: typingKey, ...typingData, branch: selectedBranch });
      }, 600);

      setTimeout(() => {
        setTypingStatus(prev => ({ ...prev, [typingKey]: undefined }));
        realTimeSync.broadcastTypingStop(typingKey);

        const replyMsg: ChatMessage = {
          id: getUniqueId('msg'),
          senderId: safeRecipientId || 'guest-1',
          senderName: safeRecipientName || 'Alexander Hayes',
          senderRole: 'guest',
          senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          recipientId: currentUser.id,
          recipientRole: 'reception',
          recipientName: currentUser.name,
          branch: selectedBranch,
          channel: 'guest',
          content: 'Thank you so much Chioma and the Front Desk team! Truly appreciate the prompt and world-class service.',
          text: 'Thank you so much Chioma and the Front Desk team! Truly appreciate the prompt and world-class service.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'text',
          status: 'read',
          read: true,
          lastSeen: 'Online'
        };

        setChatMessages(prev => [...prev, replyMsg]);
        realTimeSync.broadcastMessage(replyMsg);
        chatAudio.playReceived();
      }, 1800);
    }
  };

  const sendChatMessage = (params: {
    senderId?: string;
    senderName?: string;
    senderRole?: UserRole;
    recipientId?: string;
    recipientName?: string;
    recipientRole?: UserRole;
    text?: string;
    content?: string;
    messageType?: string;
    type?: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note' | 'contact' | 'call';
    mediaUrl?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
    replyTo?: { id: string; senderName: string; content: string; type?: string };
    locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
    contactData?: { name: string; role: string; phone: string; branch: string };
    callData?: { type: 'voice' | 'video'; duration?: string; status: 'missed' | 'completed' | 'declined' };
    branch?: string;
    channel?: string;
    broadcastTarget?: string;
  }) => {
    sendRichChatMessage({
      content: params.text || params.content || '',
      recipientRole: params.recipientRole || 'reception',
      recipientId: params.recipientId,
      recipientName: params.recipientName,
      branch: params.branch,
      channel: params.channel,
      broadcastTarget: params.broadcastTarget,
      type: (params.type || params.messageType || 'text') as any,
      messageType: params.messageType,
      mediaUrl: params.mediaUrl,
      fileName: params.fileName,
      fileSize: params.fileSize,
      voiceNoteDuration: params.voiceNoteDuration,
      receiptData: params.receiptData,
      replyTo: params.replyTo,
      locationData: params.locationData,
      contactData: params.contactData,
      callData: params.callData
    });
  };

  const sendMessage = (content: string, recipientRole: UserRole, type: 'text' | 'image' | 'voice' | 'file' = 'text', mediaUrl?: string) => {
    sendRichChatMessage({ content, recipientRole, type, mediaUrl });
  };

  const toggleReaction = (messageId: string, emoji: string) => {
    setChatMessages(prev => prev.map(m => {
      if (m.id !== messageId) return m;
      const currentReactions = { ...(m.reactions || {}) };
      if (currentReactions[emoji]) {
        currentReactions[emoji] += 1;
      } else {
        currentReactions[emoji] = 1;
      }
      return { ...m, reactions: currentReactions };
    }));
    realTimeSync.broadcastReaction(messageId, emoji, currentUser.name);
  };

  const toggleStarMessage = (messageId: string) => {
    setChatMessages(prev => prev.map(m => {
      if (m.id === messageId) {
        return { ...m, isStarred: !m.isStarred };
      }
      return m;
    }));
  };

  const clearChatMessages = (channelOrTarget?: string) => {
    if (!channelOrTarget) {
      setChatMessages([]);
    } else {
      setChatMessages(prev => prev.filter(m => m.channel !== channelOrTarget && m.recipientId !== channelOrTarget));
    }
  };

  const deleteChatMessage = (messageId: string, deleteForEveryone: boolean) => {
    if (deleteForEveryone) {
      setChatMessages(prev => prev.map(m => m.id === messageId ? { ...m, isDeletedForEveryone: true, content: 'This message was deleted', text: 'This message was deleted' } : m));
      realTimeSync.broadcastDeleteMessage(messageId, true);
    } else {
      setChatMessages(prev => prev.map(m => {
        if (m.id === messageId) {
          const deletedList = m.deletedForUsers || [];
          return { ...m, deletedForUsers: [...deletedList, currentUser.id] };
        }
        return m;
      }));
    }
  };

  const deleteChatMessageForEveryone = (messageId: string) => {
    deleteChatMessage(messageId, true);
  };

  const deleteChatMessageForMe = (messageId: string) => {
    deleteChatMessage(messageId, false);
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, read: true } : n));
  };

  const markNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  // Gallery & Image Management
  const addCategory = (categoryName: string) => {
    if (!categoryName.trim() || categories.includes(categoryName.trim())) return;
    setCategories(prev => [...prev, categoryName.trim()]);
    addAuditLog('CATEGORY_CREATED', `Created category ${categoryName.trim()}`);
  };

  const deleteCategory = (categoryName: string) => {
    setCategories(prev => prev.filter(c => c !== categoryName));
    addAuditLog('CATEGORY_DELETED', `Deleted category ${categoryName}`);
  };

  const updateRoomMediaAndPricing = (params: {
    roomId?: string;
    category: string;
    pricePerNight: number;
    weekendPrice?: number;
    holidayPrice?: number;
    images: string[];
    coverImage?: string;
    tour360Url?: string;
    tour360Type?: 'panorama' | 'video';
    description?: string;
    branch?: string;
  }) => {
    if (!isHotelOperator()) return;
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const targetBranch = enforceWriteBranch(params.branch);
    let syncedRoomSnapshot: Room | null = null;

    setRooms(prev => {
      let updated = false;
      const nextRooms = prev.map(r => {
        const isAllowedHotelRoom = isSameHotel(r.branch, lockedHotelBranch);
        if (
          isAllowedHotelRoom &&
          ((params.roomId && r.id === params.roomId) ||
            (!params.roomId && r.category === params.category && isSameHotel(r.branch, targetBranch)))
        ) {
          updated = true;
          const mergedImages = Array.from(new Set([...r.images, ...params.images]));
          const nextRoom: Room = {
            ...r,
            pricePerNight: Math.max(0, Number.isFinite(Number(params.pricePerNight)) ? Number(params.pricePerNight) : r.pricePerNight),
            weekendPrice: params.weekendPrice !== undefined ? Math.max(0, Number(params.weekendPrice) || 0) : r.weekendPrice,
            holidayPrice: params.holidayPrice !== undefined ? Math.max(0, Number(params.holidayPrice) || 0) : r.holidayPrice,
            images: mergedImages.length > 0 ? mergedImages : r.images,
            coverImage: params.coverImage || params.images[0] || r.coverImage,
            tour360Url: params.tour360Url ?? r.tour360Url,
            tour360Type: params.tour360Type ?? r.tour360Type,
            description: params.description || r.description,
            branch: targetBranch,
            lastUpdated: timestampStr,
            isApproved: true
          };
          syncedRoomSnapshot = nextRoom;
          return nextRoom;
        }
        return r;
      });

      if (!updated && params.category) {
        const newRoomRecord: Room = {
          id: getUniqueId('room'),
          number: `${params.category.substring(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
          type: `${params.category} Executive Luxury`,
          category: params.category,
          pricePerNight: Math.max(0, Number.isFinite(Number(params.pricePerNight)) ? Number(params.pricePerNight) : 0),
          weekendPrice: params.weekendPrice !== undefined ? Math.max(0, Number(params.weekendPrice) || 0) : undefined,
          holidayPrice: params.holidayPrice !== undefined ? Math.max(0, Number(params.holidayPrice) || 0) : undefined,
          capacity: 2,
          status: 'available',
          checkInStatus: 'none',
          floor: 1,
          branch: targetBranch,
          rating: 4.9,
          amenities: ['High-Speed Wi-Fi', 'Smart OLED TV', 'Rain Shower', 'Espresso Bar', '24/7 Butler Service'],
          images: params.images.length > 0 ? params.images : ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'],
          coverImage: params.coverImage || params.images[0],
          tour360Url: params.tour360Url,
          tour360Type: params.tour360Type || 'panorama',
          description: params.description || `Exquisite ${params.category} offering top-tier hospitality comfort.`,
          lastUpdated: timestampStr,
          isApproved: true
        };
        syncedRoomSnapshot = newRoomRecord;
        return [...nextRooms, newRoomRecord];
      }
      return nextRooms;
    });

    if (syncedRoomSnapshot) {
      const snap = syncedRoomSnapshot as Room;
      void offlineEngine.enqueue({
        opType: 'room_upsert',
        hotelId: getHotelId(snap.branch, branches),
        entityId: snap.id,
        payload: { branchName: snap.branch, room: snap },
        actorRole: currentRole,
        actorId: currentUser.id
      });
    }

    const historyItem: UploadHistoryItem = {
      id: getUniqueId('upl'),
      timestamp: timestampStr,
      uploadedBy: currentUser.name,
      role: currentRole,
      roomCategory: params.category,
      roomType: params.category,
      imageCount: params.images.length,
      status: 'Approved',
      branch: targetBranch
    };
    setUploadHistory(prev => [historyItem, ...prev]);
    addAuditLog('ROOM_GALLERY_UPDATED', `Uploaded ${params.images.length} photos and set rate ₦${params.pricePerNight.toLocaleString()} for ${params.category}`, targetBranch);
  };

  const deleteRoomImage = (roomId: string, imageUrl: string) => {
    if (!isHotelOperator()) return;
    setRooms(prev => prev.map(r => {
      if (r.id === roomId && isSameHotel(r.branch, lockedHotelBranch)) {
        const filteredImages = r.images.filter(img => img !== imageUrl);
        return {
          ...r,
          images: filteredImages,
          coverImage: r.coverImage === imageUrl ? (filteredImages[0] || '') : r.coverImage
        };
      }
      return r;
    }));
  };

  const approveRoomUpload = (historyId: string) => {
    setUploadHistory(prev => prev.map(h => h.id === historyId ? { ...h, status: 'Approved' } : h));
  };

  // Orders
  const addOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'status'>) => {
    const targetBranch = enforceWriteBranch(orderData.branch);
    const newOrder: Order = {
      ...orderData,
      branch: targetBranch,
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'pending',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setOrders(prev => [newOrder, ...prev]);

    setNotifications(prev => [{
      id: getUniqueId('notif'),
      title: 'New Service Order',
      message: `${orderData.guestName} ordered ${orderData.serviceType} for Room ${orderData.roomNumber} (${targetBranch})`,
      timestamp: 'Just now',
      type: 'order',
      read: false,
      branch: targetBranch
    }, ...prev]);

    void offlineEngine.enqueue({
      opType: 'record_create',
      hotelId: getHotelId(targetBranch, branches),
      entityId: newOrder.id,
      payload: {
        branchName: targetBranch,
        recordId: newOrder.id,
        recordType: 'order',
        title: `${orderData.serviceType} Order — Room ${orderData.roomNumber}`,
        summary: `${orderData.guestName} requested ${orderData.items.map(i => i.title).join(', ')}`,
        amount: orderData.totalAmount,
        status: 'pending'
      },
      actorRole: currentRole,
      actorId: currentUser.id
    });
  };

  const updateOrderStatus = (id: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  // Per-Hotel Items & Services CRUD (EXCLUSIVELY Manager & Reception of the Owning Hotel)
  const addRoomServiceItem = (data: Omit<RoomServiceItem, 'id' | 'hotelId' | 'rating'>): RoomServiceItem => {
    if (!isHotelOperator()) {
      throw new Error('Only Hotel Manager and Reception staff can upload new services to their hotel database.');
    }
    const targetBranch = enforceWriteBranch(data.branch);
    const hotelId = getHotelId(targetBranch, branches);
    const newItem: RoomServiceItem = {
      ...data,
      id: getUniqueId('srv'),
      branch: targetBranch,
      hotelId,
      rating: 4.9
    };
    setRoomServices(prev => [newItem, ...prev]);
    addAuditLog('HOTEL_ITEM_UPLOADED', `Uploaded item "${newItem.title}" (${newItem.category}) to ${targetBranch}`, targetBranch);
    void offlineEngine.enqueue({
      opType: 'service_upsert',
      hotelId: getHotelId(targetBranch, branches),
      entityId: newItem.id,
      payload: { branchName: targetBranch, item: newItem },
      actorRole: currentRole,
      actorId: currentUser.id
    });
    return newItem;
  };

  const updateRoomServiceItem = (id: string, updates: Partial<RoomServiceItem>) => {
    if (!isHotelOperator()) return;
    let updatedItemSnapshot: RoomServiceItem | null = null;
    setRoomServices(prev => prev.map(item => {
      if (item.id !== id) return item;
      if (!isSameHotel(item.branch, lockedHotelBranch)) {
        return item;
      }
      const nextBranch = enforceWriteBranch(item.branch);
      const nextItem: RoomServiceItem = {
        ...item,
        ...updates,
        price:
          updates.price !== undefined
            ? Math.max(0, Number.isFinite(Number(updates.price)) ? Number(updates.price) : item.price)
            : item.price,
        branch: nextBranch,
        hotelId: getHotelId(nextBranch, branches)
      };
      updatedItemSnapshot = nextItem;
      return nextItem;
    }));
    if (updatedItemSnapshot) {
      const snap = updatedItemSnapshot as RoomServiceItem;
      addAuditLog('HOTEL_ITEM_UPDATED', `Updated service "${snap.title}" — ₦${snap.price.toLocaleString()}`, snap.branch);
      void offlineEngine.enqueue({
        opType: 'service_upsert',
        hotelId: getHotelId(snap.branch, branches),
        entityId: snap.id,
        payload: { branchName: snap.branch, item: snap },
        actorRole: currentRole,
        actorId: currentUser.id
      });
    }
  };

  const deleteRoomServiceItem = (id: string) => {
    if (!isHotelOperator()) return;
    setRoomServices(prev => prev.filter(item => {
      if (item.id !== id) return true;
      if (!isSameHotel(item.branch, lockedHotelBranch)) {
        return true;
      }
      return false;
    }));
    addAuditLog('HOTEL_ITEM_DELETED', `Deleted hotel item ${id}`, lockedHotelBranch);
  };

  // Per-Hotel Activity Schedules CRUD (Strictly Scoped to Owning Hotel & Manager/Reception Only)
  const addHotelSchedule = (
    data: Omit<HotelActivitySchedule, 'id' | 'hotelId' | 'createdBy' | 'createdAt'>
  ): HotelActivitySchedule => {
    if (!isHotelOperator()) {
      throw new Error('Only Manager and Reception can upload schedules for their hotel.');
    }
    const targetBranch = enforceWriteBranch(data.branch);
    const hotelId = getHotelId(targetBranch, branches);
    const newSchedule: HotelActivitySchedule = {
      ...data,
      id: getUniqueId('sch'),
      hotelId,
      branch: targetBranch,
      createdBy: currentUser.name || currentRole,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setSchedules(prev => [newSchedule, ...prev]);
    addAuditLog('HOTEL_SCHEDULE_CREATED', `Scheduled "${newSchedule.title}" on ${newSchedule.date} for ${targetBranch}`, targetBranch);
    void offlineEngine.enqueue({
      opType: 'schedule_upsert',
      hotelId: getHotelId(targetBranch, branches),
      entityId: newSchedule.id,
      payload: { branchName: targetBranch, schedule: newSchedule },
      actorRole: currentRole,
      actorId: currentUser.id
    });
    return newSchedule;
  };

  const updateHotelSchedule = (
    id: string,
    updates: Partial<Pick<HotelActivitySchedule, 'title' | 'category' | 'date' | 'startTime' | 'endTime' | 'location' | 'description' | 'status'>>
  ) => {
    if (!isHotelOperator()) return;
    let updatedScheduleSnapshot: HotelActivitySchedule | null = null;
    setSchedules(prev => prev.map(sc => {
      if (sc.id !== id) return sc;
      if (!isSameHotel(sc.branch, lockedHotelBranch)) {
        return sc;
      }
      const next = { ...sc, ...updates };
      updatedScheduleSnapshot = next;
      return next;
    }));
    if (updatedScheduleSnapshot) {
      const snap = updatedScheduleSnapshot as HotelActivitySchedule;
      void offlineEngine.enqueue({
        opType: 'schedule_upsert',
        hotelId: getHotelId(snap.branch, branches),
        entityId: snap.id,
        payload: { branchName: snap.branch, schedule: snap },
        actorRole: currentRole,
        actorId: currentUser.id
      });
    }
  };

  const deleteHotelSchedule = (id: string) => {
    if (!isHotelOperator()) return;
    setSchedules(prev => prev.filter(sc => {
      if (sc.id !== id) return true;
      if (!isSameHotel(sc.branch, lockedHotelBranch)) {
        return true;
      }
      return false;
    }));
    addAuditLog('HOTEL_SCHEDULE_DELETED', `Deleted schedule ${id}`, lockedHotelBranch);
  };

  const triggerSync = () => {
    setIsSyncing(true);
    void offlineEngine
      .flush()
      .then(() => {
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastSyncTime(nowStr);
      })
      .finally(() => {
        setIsSyncing(false);
        setShowSyncModal(true);
      });
  };

  const triggerRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const triggerExport = (title: string, type: string, payload: any) => {
    setExportData({ title, type, payload });
    setShowExportModal(true);
  };

  const unreadMessageCount = chatMessages.filter(m => !m.read && m.recipientRole === currentRole).length;
  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        loginTheme,
        setLoginTheme,
        themeEngineConfig,
        setThemeEngineConfig,
        themeHistory,
        applyThemeEngineConfig,
        rollbackThemeEngineConfig,
        resetThemeEngineDefaults,
        isDarkMode,
        setIsDarkMode,
        isLoggedIn,
        setIsLoggedIn,
        currentRole,
        setCurrentRole,
        activePortal,
        setActivePortal,
        loginToPortal,
        pendingDestination,
        setPendingDestination,
        pendingServiceFilter,
        setPendingServiceFilter,
        currentUser,
        setCurrentUser,
        selectedCurrency,
        currency: selectedCurrency,
        setSelectedCurrency,
        formatCurrency,
        convertCurrency,
        selectedBranch,
        setSelectedBranch,
        lockedHotelBranch,
        activeBranches,
        rooms,
        bookings,
        payments,
        transactions: payments,
        invoices,
        orders,
        chatMessages,
        messages: chatMessages,
        notifications,
        auditLogs,
        branches,
        staff,
        roomServices,
        schedules,
        categories,
        uploadHistory,
        loginCodes,
        hotelAccounts,
        exportModules,
        liveModules,
        moduleAuditLogs,
        restorePoints,
        updateCurrentUser,
        liveCheckInRoom,
        liveCheckOutRoom,
        toggleRoomStatus,
        updateRoomStatus: toggleRoomStatus,
        updateRoomPriceAndCategory,
        updateRoomDetails,
        addRoom,
        deleteRoom,
        addBooking,
        submitGuestBookingRequest,
        acceptBookingWithPaymentDetails,
        submitPaymentEvidenceToChat,
        confirmBookingPaymentAndReserve,
        guestCheckInBooking,
        guestCheckOutBooking,
        updateBookingStatus,
        cancelBooking,
        transferBookingRoom,
        addPayment,
        hotelAccountsList,
        updateHotelAccount,
        toggleHotelAccountStatus,
        addHotelAccount,
        toggleBranchStatus,
        addBranch,
        updateBranch,
        deleteBranch,
        updateStaffMember,
        addStaffMember,
        deleteStaffMember,
        payStaffMember,
        payAllStaffInBranch,
        generateLoginCode,
        revokeLoginCode,
        validateLoginCode,
        managerAccounts,
        managerAuditLogs,
        authenticatedManager,
        staffAttendance,
        createManagerAccount,
        setManagerAccountStatus,
        resetManagerPassword,
        reassignManagerBranch,
        updateManagerAccount,
        authenticateManager,
        changeManagerPassword,
        logoutManagerSession,
        recordStaffAttendance,
        staffCheckIn,
        staffCheckOut,
        staffRosters,
        upsertRosterEntry,
        deleteRosterEntry,
        postRosterToReception,
        receptionAccounts,
        receptionAuditLogs,
        authenticatedReception,
        createReceptionAccount,
        setReceptionAccountStatus,
        resetReceptionPassword,
        authenticateReception,
        changeReceptionPassword,
        logoutReceptionSession,
        toggleModuleFreeze,
        toggleExportModuleStatus: toggleModuleFreeze,
        upgradeModule,
        upgradeModuleVersion: upgradeModule,
        backupModuleZip,
        downloadModuleZip: backupModuleZip,
        backupAllModulesZip,
        toggleLiveModuleFreeze,
        setLiveModuleStatus,
        toggleLiveModuleVisibility,
        updateLiveModule,
        upgradeLiveModule,
        replaceLiveModule,
        addLiveModule,
        deleteLiveModule,
        resetLiveModule,
        resetAllLiveModules,
        getLiveModuleForTab,
        createRestorePoint,
        restoreToSnapshot,
        sendRichChatMessage,
        sendChatMessage,
        sendMessage,
        toggleReaction,
        toggleStarMessage,
        clearChatMessages,
        deleteChatMessage,
        deleteChatMessageForEveryone,
        deleteChatMessageForMe,
        markNotificationRead,
        markNotificationsAsRead,
        typingStatus,
        setTypingStatus,
        addCategory,
        deleteCategory,
        updateRoomMediaAndPricing,
        deleteRoomImage,
        approveRoomUpload,
        addOrder,
        updateOrderStatus,
        addRoomServiceItem,
        updateRoomServiceItem,
        deleteRoomServiceItem,
        addHotelSchedule,
        updateHotelSchedule,
        deleteHotelSchedule,
        isCartOpen,
        setIsCartOpen,
        isSidebarCollapsed,
        setIsSidebarCollapsed,
        toggleSidebarCollapsed,
        isOfflineMode,
        setIsOfflineMode,
        toggleOfflineMode,
        isSyncing,
        lastSyncTime,
        triggerSync,
        isRefreshing,
        triggerRefresh,
        showSyncModal,
        setShowSyncModal,
        showQRScanner,
        setShowQRScanner,
        showExportModal,
        setShowExportModal,
        exportData,
        triggerExport,
        unreadMessageCount,
        unreadNotificationCount
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
