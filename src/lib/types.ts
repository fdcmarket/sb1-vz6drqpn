export interface Livestock {
  id: string;
  peternak_id: string;
  nama: string;
  kode_ternak?: string;
  spesies: string;
  jenis_kelamin: string;
  tanggal_lahir: string;
  berat_badan: number;
  status_kesehatan: string;
  lokasi_kandang: string;
  foto_url?: string;
  created_at: string;
  updated_at: string;
}

export interface LivestockFormData {
  nama: string;
  kode_ternak?: string;
  spesies: string;
  jenis_kelamin: string;
  tanggal_lahir: string;
  berat_badan: number;
  status_kesehatan: string;
  lokasi_kandang: string;
  catatan?: string;
}

export const SPESIES_OPTIONS = [
  'Sapi',
  'Kambing',
  'Domba',
  'Ayam',
  'Lainnya'
] as const;

export const JENIS_KELAMIN_OPTIONS = [
  'Jantan',
  'Betina'
] as const;

export const STATUS_KESEHATAN_OPTIONS = [
  'Sehat',
  'Sakit',
  'Karantina'
] as const;

export interface IoTDevice {
  id: string;
  device_id: string;
  name: string;
  device_type?: string;
  location?: string;
  metadata?: Record<string, any>;
  status: 'online' | 'offline';
  last_seen?: string;
  created_at: string;
  updated_at: string;
}

export interface IoTDeviceFormData {
  device_id: string;
  name: string;
  device_type?: string;
  location?: string;
  metadata?: Record<string, any>;
}

export interface IoTLog {
  id: string;
  device_id: string;
  payload: Record<string, any>;
  received_at: string;
}

export const DEVICE_TYPE_OPTIONS = [
  'temperature_sensor',
  'humidity_sensor',
  'feeder',
  'gateway',
  'other'
] as const;

export interface FeedSchedule {
  id: string;
  livestock_id: string;
  livestock_code?: string;
  tanggal: string;
  waktu_pemberian: string;
  jumlah_pakan: number;
  jenis_pakan?: string;
  status: 'scheduled' | 'completed' | 'skipped' | 'pending';
  catatan?: string;
  device_id?: string;
  created_at: string;
  updated_at: string;
  livestock?: Livestock;
}

export interface FeedScheduleFormData {
  livestock_id: string;
  livestock_code?: string;
  tanggal: string;
  waktu_pemberian: string;
  jumlah_pakan: number;
  jenis_pakan?: string;
  catatan?: string;
  device_id?: string;
}

export interface FeedLog {
  id: string;
  schedule_id: string;
  livestock_id?: string;
  status: 'completed' | 'skipped';
  actual_quantity?: number;
  notes?: string;
  device_id?: string;
  payload?: Record<string, any>;
  executed_at: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id?: string;
  type: string;
  title: string;
  message: string;
  reference_id?: string;
  reference_type?: string;
  is_read: boolean;
  created_at: string;
}

export const FEED_STATUS_OPTIONS = [
  'scheduled',
  'completed',
  'skipped',
  'pending'
] as const;

export type AppRole = 'admin' | 'manager' | 'staff' | 'viewer';

export const APP_ROLE_OPTIONS: AppRole[] = ['admin', 'manager', 'staff', 'viewer'];

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Administrator',
  manager: 'Manager',
  staff: 'Staff',
  viewer: 'Viewer'
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  admin: 'Full system access and user management',
  manager: 'Farm/location management and oversight',
  staff: 'Daily operations (feeding, health checks)',
  viewer: 'Read-only access to data'
};

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  context_type: string;
  context_id?: string;
  granted_by?: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    email: string;
  };
}

export interface UserRoleFormData {
  user_id: string;
  role: AppRole;
  context_type: string;
  context_id?: string;
}

export interface SearchUser {
  id: string;
  email: string;
  created_at: string;
}

export type SaleType = 'sell_now' | 'consignment';
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'completed' | 'cancelled' | 'refunded';
export type PaymentStatus = 'initiated' | 'pending_verification' | 'succeeded' | 'failed' | 'refunded';
export type EscrowStatus = 'held' | 'released' | 'refunded';
export type ListingStatus = 'draft' | 'published' | 'archived';

export const SALE_TYPE_OPTIONS: SaleType[] = ['sell_now', 'consignment'];
export const ORDER_STATUS_OPTIONS: OrderStatus[] = ['pending', 'paid', 'processing', 'completed', 'cancelled', 'refunded'];
export const LISTING_STATUS_OPTIONS: ListingStatus[] = ['draft', 'published', 'archived'];

export const SALE_TYPE_LABELS: Record<SaleType, string> = {
  sell_now: 'Jual Lepas',
  consignment: 'Titip Pemeliharaan'
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Menunggu Pembayaran',
  paid: 'Dibayar',
  processing: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  refunded: 'Dikembalikan'
};

export interface Listing {
  id: string;
  seller_id: string;
  livestock_id?: string;
  title: string;
  description?: string;
  price_idr: number;
  price_currency: string;
  price_minor?: number;
  stock: number;
  sale_type: SaleType[];
  status: ListingStatus;
  images?: string[];
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  livestock?: Livestock;
  seller?: {
    id: string;
    email: string;
  };
}

export interface ListingFormData {
  livestock_id?: string;
  title: string;
  description?: string;
  price_idr: number;
  stock: number;
  sale_type: SaleType[];
  images?: string[];
  metadata?: Record<string, any>;
}

export interface Order {
  id: string;
  buyer_id: string;
  listing_id: string;
  quantity: number;
  total_amount: number;
  currency: string;
  status: OrderStatus;
  payment_method?: string;
  payment_provider_id?: string;
  escrow_id?: string;
  notes?: string;
  metadata?: Record<string, any>;
  payment_instructions?: string;
  payment_deadline?: string;
  bank_account_id?: string;
  created_at: string;
  updated_at: string;
  listing?: Listing;
  buyer?: {
    id: string;
    email: string;
  };
  escrow?: Escrow;
  bank_account?: BankAccount;
}

export interface OrderItem {
  id: string;
  order_id: string;
  listing_id: string;
  price: number;
  quantity: number;
  subtotal: number;
  created_at: string;
  listing?: Listing;
}

export interface Payment {
  id: string;
  order_id: string;
  provider: string;
  provider_event?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  raw_payload?: Record<string, any>;
  processed_at?: string;
  created_at: string;
  order?: Order;
}

export interface Escrow {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: EscrowStatus;
  release_timestamp?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Refund {
  id: string;
  payment_id: string;
  amount: number;
  reason?: string;
  status: PaymentStatus;
  provider_refund_id?: string;
  metadata?: Record<string, any>;
  created_at: string;
  payment?: Payment;
}

export interface CreateOrderData {
  buyer_id: string;
  listing_id: string;
  quantity: number;
  payment_method?: string;
  notes?: string;
}

export interface PaymentIntentData {
  order_id: string;
  provider: 'stripe' | 'midtrans';
  return_url?: string;
}

export interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  branch?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentProof {
  id: string;
  payment_id: string;
  order_id: string;
  image_url: string;
  uploaded_by: string;
  bank_account_id?: string;
  transfer_date?: string;
  transfer_amount?: number;
  sender_name?: string;
  notes?: string;
  verified_by?: string;
  verified_at?: string;
  verification_notes?: string;
  created_at: string;
  bank_account?: BankAccount;
}

export interface UploadPaymentProofData {
  payment_id: string;
  order_id: string;
  image_url: string;
  bank_account_id?: string;
  transfer_date?: string;
  transfer_amount?: number;
  sender_name?: string;
  notes?: string;
}
