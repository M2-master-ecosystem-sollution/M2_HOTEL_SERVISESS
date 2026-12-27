export type LoginTheme = 'skin_obsidian_navy' | 'skin_electric_purple' | 'skin_forest_ivory' | string;
export type UserRole = 'guest' | 'reception' | 'manager' | 'admin';
export type PortalType = 'user' | 'reception' | 'manager' | 'super_admin';
export type FooterNavItemId = 'rooms' | 'dining' | 'spa' | 'services' | 'payments' | 'reports';

export interface PendingDestination {
  itemId: FooterNavItemId;
  label: string;
  requiredPortals: PortalType[];
  serviceFilter?: string;
}

export type CurrencyCode = 'NGN' | 'USD' | 'EUR' | 'GBP';

export type ThemeStyleCategory = 'all' | 'professional' | 'premium' | 'technology' | 'spatial_3d';

export interface ThemeColorTokens {
  primary: string;
  primaryHover: string;
  accent: string;
  accentText: string;
  bgLight: string;
  bgDark: string;
  cardLight: string;
  cardDark: string;
  borderLight: string;
  borderDark: string;
  glowColor: string;
  surface3d: string;
  textLight: string;
  textDark: string;
}

export interface ThemeProfile {
  id: string;
  name: string;
  category: ThemeStyleCategory;
  description: string;
  tagline: string;
  primaryHex: string;
  accentHex: string;
  glowColor: string;
  bgGradient: string;
  cardBg: string;
  accentBg: string;
  accentText: string;
  buttonGradient: string;
  orbColor1: string;
  orbColor2: string;
  tokens: ThemeColorTokens;
  previewColors: string[];
}

export interface MotionProfile {
  id: string;
  name: string;
  category: 'cinematic' | 'tactile' | 'spatial_3d' | 'minimal' | 'glass';
  description: string;
  entranceDuration: number; // ms
  entranceEasing: [number, number, number, number] | string;
  landingYOffset: number;
  initialScale: number;
  hoverScale: number;
  buttonPressScale: number;
  perspectiveDepth: number; // px
  tiltMaxAngle: number; // degrees
  glowSpread: number;
  blurStrength: number; // px
  features: string[];
}

export interface ThemeEngineConfig {
  authThemeId: string;
  authMotionId: string;
  appThemeId: string;
  appMotionId: string;
  enableGpuAcceleration: boolean;
  reducedMotion: boolean;
  activeTarget: 'auth' | 'app';
  lastModified: string;
}

export interface ThemeHistorySnapshot {
  id: string;
  timestamp: string;
  label: string;
  config: ThemeEngineConfig;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  phone?: string;
  whatsapp?: string;
  walletBalance?: number;
  roomNumber?: string;
  loyaltyTier?: 'Silver Member' | 'Gold Elite' | 'Platinum VIP' | 'Diamond Club';
  loyaltyPoints?: number;
  nationalId?: string;
  passportNumber?: string;
  homeAddress?: string;
  country?: string;
  dietaryPreference?: string;
  roomPreference?: string;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  nextOfKinAddress?: string;
  nextOfKinStatus?: string;
  memberSince?: string;
  totalStays?: number;
  branch?: string;
  // Security & 2FA
  twoFactorEnabled?: boolean;
  twoFactorMethod?: 'sms' | 'email' | 'authenticator';
  nin?: string;
  bvn?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
}

export type RoomStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'maintenance';
export type RoomCategory = 
  | 'Standard Room' 
  | 'Deluxe Room' 
  | 'Executive Room' 
  | 'Executive Suite' 
  | 'Presidential Suite' 
  | 'Royal Room' 
  | 'VIP Penthouse' 
  | 'Conference Hall' 
  | 'Banquet Hall' 
  | 'Dining Room' 
  | 'Family Suite';

export interface Room {
  id: string;
  number: string;
  type: string; // e.g., 'Deluxe Ocean Suite', 'Executive King', 'Royal Penthouse'
  category: RoomCategory | string;
  pricePerNight: number; // in NGN (Base Currency)
  weekendPrice?: number;
  holidayPrice?: number;
  capacity: number;
  status: RoomStatus;
  checkInStatus?: 'checked_in' | 'checked_out' | 'none';
  lastCheckInOutTime?: string;
  floor: number;
  branch: string;
  rating: number;
  amenities: string[];
  images: string[];
  coverImage?: string;
  tour360Url?: string;
  tour360Type?: 'panorama' | 'video';
  description: string;
  lastUpdated?: string;
  isApproved?: boolean;
  currentGuestName?: string;
  currentBookingId?: string;
  isPaid?: boolean;
}

export interface UploadHistoryItem {
  id: string;
  timestamp: string;
  uploadedBy: string;
  role: UserRole;
  roomCategory: string;
  roomType: string;
  imageCount: number;
  status: 'Approved' | 'Pending Approval';
  branch?: string;
}

export interface HotelGalleryImage {
  id: string;
  branch: string;
  title: string;
  category: string;
  imageUrl: string;
  caption: string;
  isSample: boolean;
  addedAt: string;
}

export interface BookingPaymentDetails {
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  currency?: string;
  referenceNote?: string;
  sentAt: string;
  sentBy?: string;
}

export interface BookingPaymentEvidence {
  receiptImageUrl: string;
  fileName?: string;
  reference?: string;
  note?: string;
  submittedAt: string;
}

export interface Booking {
  id: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomId: string;
  roomNumber: string;
  roomType: string;
  branch: string;
  checkIn: string;
  checkOut: string;
  totalGuests: number;
  totalAmount: number;
  status:
    | 'pending'
    | 'pending_acceptance'
    | 'accepted_awaiting_payment'
    | 'confirmed'
    | 'checked_in'
    | 'checked_out'
    | 'cancelled';
  paymentStatus: 'paid' | 'pending' | 'partial' | 'partially_paid' | 'refunded';
  paymentMethod?: PaymentMethod | string;
  category?: string;
  qrCode: string;
  specialRequests?: string;
  createdAt: string;
  roomImage?: string;
  // Guest Booking Request Form (visible to Reception; hidden from Manager activity summary)
  whatsappNumber?: string;
  ninNumber?: string;
  addressLga?: string;
  state?: string;
  nationality?: string;
  arrivalTime?: string;
  arrivalDate?: string;
  // Reception acceptance & payment settlement workflow
  paymentDetails?: BookingPaymentDetails;
  paymentEvidence?: BookingPaymentEvidence;
  acceptedAt?: string;
  acceptedBy?: string;
  paymentConfirmedAt?: string;
  paymentConfirmedBy?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
}

export type PaymentMethod = 
  | 'Credit/Debit Card' 
  | 'Apple Pay' 
  | 'Google Pay' 
  | 'PayPal' 
  | 'Bank Transfer' 
  | 'Crypto (USDT/BTC)' 
  | 'Paystack' 
  | 'Flutterwave' 
  | 'Monnify' 
  | 'Wallet' 
  | 'Cash' 
  | 'POS' 
  | 'Transfer';

export interface Payment {
  id: string;
  bookingId: string;
  guestName: string;
  guestEmail?: string;
  roomNumber?: string;
  branch?: string;
  amount: number;
  currency?: string;
  method: PaymentMethod;
  status: 'successful' | 'pending' | 'failed' | 'refunded';
  date: string;
  reference: string;
  description?: string;
  cardLast4?: string;
  payerDetails?: string;
  receiptUrl?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  guestName: string;
  guestEmail: string;
  roomNumber: string;
  branch?: string;
  issueDate: string;
  dueDate: string;
  items: { description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  tax: number;
  discount: number;
  totalAmount: number;
  status: 'paid' | 'unpaid' | 'overdue';
}

export interface RoomServiceItem {
  id: string;
  title: string;
  category: 'Food' | 'Beverage' | 'Restaurant' | 'Laundry' | 'Spa' | 'Transport' | 'Airport Pickup' | 'Tour' | 'Tour Guide' | 'Room Service';
  price: number;
  rating: number;
  image: string;
  description: string;
  prepTime?: string;
  branch?: string;
  hotelId?: string;
}

export type HotelScheduleCategory =
  | 'Event'
  | 'Check-In'
  | 'Dining'
  | 'Spa'
  | 'Housekeeping'
  | 'Tour'
  | 'Maintenance'
  | 'Meeting';

export type HotelScheduleStatus = 'scheduled' | 'active' | 'completed' | 'cancelled';

export interface HotelActivitySchedule {
  id: string;
  hotelId: string;
  branch: string;
  title: string;
  category: HotelScheduleCategory;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  status: HotelScheduleStatus;
  createdBy: string;
  createdAt: string;
}

export interface Order {
  id: string;
  guestId: string;
  guestName: string;
  roomNumber: string;
  branch?: string;
  serviceType: 'Restaurant' | 'Laundry' | 'Spa' | 'Airport Pickup' | 'Tour Guide' | 'Room Service';
  items: { title: string; count: number; price: number }[];
  totalAmount: number;
  status: 'pending' | 'preparing' | 'in_transit' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderAvatar?: string;
  recipientId: string;
  recipientRole: UserRole;
  recipientName?: string;
  branch?: string;
  channel?: 'broadcast' | 'reception' | 'guest' | 'admin' | 'support' | string;
  broadcastTarget?: 'all' | 'branch' | 'reception' | 'admin' | 'guest' | string;
  content: string;
  text?: string;
  timestamp: string;
  type: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note' | 'contact' | 'call';
  messageType?: string;
  mediaUrl?: string;
  attachmentUrl?: string;
  attachmentType?: 'image' | 'receipt' | 'document';
  bookingId?: string;
  fileName?: string;
  fileSize?: string;
  voiceNoteDuration?: number;
  receiptData?: any;
  reactions?: { [emoji: string]: number };
  replyTo?: { id: string; senderName: string; content: string; type?: string };
  isStarred?: boolean;
  locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
  contactData?: { name: string; role: string; phone: string; branch: string };
  callData?: { type: 'voice' | 'video'; duration?: string; status: 'missed' | 'completed' | 'declined' };
  status?: 'sent' | 'delivered' | 'read';
  read: boolean;
  isDeletedForEveryone?: boolean;
  deletedForUsers?: string[];
  lastSeen?: string;
}

export interface TypingStatusInfo {
  isTyping: boolean;
  senderName: string;
  senderRole: UserRole | string;
  avatar?: string;
  channel?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'booking' | 'payment' | 'housekeeping' | 'order' | 'system';
  read: boolean;
  branch?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: string;
  details: string;
  ipAddress: string;
  branch?: string;
}

export interface HotelBranch {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  totalRooms: number;
  occupancyRate: number;
  managerName: string;
  status: 'active' | 'inactive' | 'maintenance';
  location?: string;
  occupiedRooms?: number;
  revenueToday?: number;
  totalStaff?: number;
  receptionAdminsCount?: number;
  roomServicesCount?: number;
}

export type StaffCategory = 
  | 'Admin' 
  | 'Receptionist' 
  | 'Cleaners' 
  | 'Kitchen Workers' 
  | 'Laundry Workers' 
  | 'Drivers' 
  | 'Gate Manager/Security' 
  | 'Maintenance' 
  | 'Manager';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  category: StaffCategory;
  branch: string;
  email: string;
  phone: string;
  whatsapp?: string;
  address?: string;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  receptionUid?: string;
  status: 'on_duty' | 'off_duty' | 'on_leave';
  rating: number;
  // Complete Staff & Nigerian Payroll Details
  accountNumber: string;
  bankName: string;
  accountName: string;
  bvn: string;
  nin: string;
  avatar: string;
  monthlySalary: number; // in NGN ₦
  payrollStatus: 'paid' | 'pending' | 'processing';
  lastPaidDate?: string;
}

export interface ReceptionLoginCode {
  id: string;
  code: string;
  branch: string;
  assignedStaffName: string;
  role: 'reception' | 'admin_staff';
  status: 'active' | 'used' | 'expired' | 'revoked';
  createdAt: string;
  expiresAt: string;
  generatedBy: string;
}

export interface HotelAccountDetail {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  branchName: string;
  isActiveForReception: boolean;
  isActiveForGuest: boolean;
  paymentGatewayKey?: string;
  posTerminalId?: string;
}

export interface HotelBankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  branch: string;
  isActive: boolean;
}

export interface PaymentTransaction {
  id: string;
  reference: string;
  guestName: string;
  roomNumber?: string;
  roomType?: string;
  branch: string;
  amount: number;
  paymentMethod: string;
  date: string;
  status: 'successful' | 'pending' | 'failed';
  receiptUrl?: string;
}

export interface RestorePoint {
  id: string;
  name: string;
  timestamp: string;
  size: string;
  createdBy: string;
}

export interface ExportModule {
  id: string;
  name: string;
  code?: string;
  version: string;
  description: string;
  status: 'active' | 'frozen' | 'upgrading';
  lastBackup?: string;
  lastUpdated?: string;
  size?: string;
  sizeMb?: number;
  dependencies?: string[];
}

export type LiveModuleStatus = 'active' | 'frozen' | 'maintenance' | 'deprecated';

export type LiveModuleCategory = 'operations' | 'finance' | 'guest' | 'staff' | 'platform';

export interface LiveModuleConfig {
  id: string;
  code: string;
  name: string;
  description: string;
  version: string;
  category: LiveModuleCategory;
  status: LiveModuleStatus;
  visibleInNav: boolean;
  targetPortals: PortalType[];
  routeTab: string;
  endpoint: string;
  protected?: boolean;
  isCustom?: boolean;
  maintenanceNote?: string;
  releaseNotes?: string;
  replacedFrom?: string;
  upgradeCount: number;
  replaceCount: number;
  lastUpdated: string;
  updatedBy: string;
}

export interface LiveModuleAuditEntry {
  id: string;
  moduleId: string;
  moduleName: string;
  action: 'update' | 'upgrade' | 'replace' | 'freeze' | 'unfreeze' | 'maintenance' | 'visibility' | 'create' | 'delete' | 'reset';
  summary: string;
  previousVersion?: string;
  nextVersion?: string;
  performedBy: string;
  timestamp: string;
}

export type ManagerAccountStatus = 'active' | 'suspended' | 'revoked';

export interface ManagerAccount {
  id: string;
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  branch: string;
  role: 'manager';
  status: ManagerAccountStatus;
  passwordHash: string;
  passwordSalt: string;
  passwordAlgo: 'PBKDF2-SHA256';
  passwordIterations: number;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastLoginAt?: string;
  failedLoginAttempts: number;
  lockedUntil?: string | null;
  notes?: string;
}

export type ManagerAuditAction =
  | 'CREATED'
  | 'CREDENTIAL_GENERATED'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGED'
  | 'ACTIVATED'
  | 'SUSPENDED'
  | 'REVOKED'
  | 'BRANCH_CHANGED'
  | 'PROFILE_UPDATED'
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'ACCOUNT_LOCKED';

export interface ManagerAccountAuditEntry {
  id: string;
  managerUid: string;
  managerName: string;
  branch: string;
  action: ManagerAuditAction;
  details: string;
  performedBy: string;
  performedByRole: UserRole;
  timestamp: string;
}

export interface ManagerAuthSession {
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  branch: string;
  role: 'manager';
  mustChangePassword: boolean;
  authenticatedAt: string;
}

export type ManagerPermission =
  | 'manage_hotel_ops'
  | 'supervise_reception'
  | 'view_branch_financials'
  | 'monitor_bookings'
  | 'manage_housekeeping'
  | 'manage_dining_spa_services'
  | 'view_branch_reports'
  | 'view_branch_analytics'
  | 'manage_super_admins'
  | 'manage_managers'
  | 'change_global_config'
  | 'change_auth_architecture'
  | 'assign_super_admin'
  | 'modify_security_settings'
  | 'access_other_branch'
  | 'manage_global_modules';

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffRole?: string;
  staffCategory?: string;
  branch: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  checkInIso?: string;
  checkOutIso?: string;
  totalMinutes?: number;
  status: 'present' | 'late' | 'absent' | 'on_leave';
  recordedBy: string;
  notes?: string;
  method?: 'self' | 'reception' | 'manager';
}

export type RosterDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface StaffRosterEntry {
  id: string;
  branch: string;
  staffId?: string;
  staffName: string;
  phone: string;
  category: string;
  role?: string;
  shiftLabel: string;
  startTime: string;
  endTime: string;
  workingDays: RosterDay[];
  notes?: string;
  status: 'draft' | 'published';
  postedAt?: string;
  postedBy?: string;
  updatedAt: string;
}

export type ReceptionAccountStatus = 'active' | 'suspended' | 'revoked';

export interface ReceptionAccount {
  id: string;
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  branch: string;
  role: 'reception';
  status: ReceptionAccountStatus;
  staffMemberId?: string;
  passwordHash: string;
  passwordSalt: string;
  passwordAlgo: 'PBKDF2-SHA256';
  passwordIterations: number;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByManagerUid?: string;
  lastLoginAt?: string;
  failedLoginAttempts: number;
  lockedUntil?: string | null;
  notes?: string;
}

export type ReceptionAuditAction =
  | 'CREATED'
  | 'CREDENTIAL_GENERATED'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGED'
  | 'ACTIVATED'
  | 'SUSPENDED'
  | 'REVOKED'
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'ACCOUNT_LOCKED';

export interface ReceptionAccountAuditEntry {
  id: string;
  receptionUid: string;
  receptionName: string;
  branch: string;
  action: ReceptionAuditAction;
  details: string;
  performedBy: string;
  performedByRole: UserRole;
  timestamp: string;
}

export interface ReceptionAuthSession {
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  branch: string;
  role: 'reception';
  mustChangePassword: boolean;
  authenticatedAt: string;
}

