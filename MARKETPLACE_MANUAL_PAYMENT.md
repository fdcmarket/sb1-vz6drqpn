# Marketplace Manual Payment System - Ternakindo

## 🎯 Overview

Sistem pembayaran marketplace Ternakindo menggunakan **manual bank transfer** yang cocok untuk konteks Indonesia. Sistem ini memungkinkan pembeli transfer ke rekening bank platform, upload bukti transfer, dan admin memverifikasi pembayaran.

---

## ✅ IMPLEMENTATION COMPLETE

### **Key Changes from Stripe:**
- ❌ **REMOVED:** Stripe Edge Functions (payment-create-intent, payment-webhook)
- ❌ **REMOVED:** Stripe API integration
- ✅ **ADDED:** Manual bank transfer flow
- ✅ **ADDED:** Payment proof upload system
- ✅ **ADDED:** Admin verification workflow

---

## 📊 DATABASE SCHEMA

### New Tables

#### **1. bank_accounts**
Platform bank accounts untuk menerima pembayaran.

```sql
CREATE TABLE bank_accounts (
  id UUID PRIMARY KEY,
  bank_name TEXT NOT NULL,              -- e.g., 'Bank BCA', 'Bank Mandiri'
  account_number TEXT NOT NULL,         -- Nomor rekening
  account_holder_name TEXT NOT NULL,    -- Atas nama
  branch TEXT,                          -- Cabang (optional)
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

**Default Bank Accounts:**
- Bank Central Asia (BCA) - 1234567890
- Bank Mandiri - 9876543210
- Bank Rakyat Indonesia (BRI) - 5555666677

#### **2. payment_proofs**
Bukti transfer yang diupload buyer.

```sql
CREATE TABLE payment_proofs (
  id UUID PRIMARY KEY,
  payment_id UUID REFERENCES payments(id),
  order_id UUID REFERENCES orders(id),
  image_url TEXT NOT NULL,              -- URL bukti transfer
  uploaded_by UUID REFERENCES auth.users(id),
  bank_account_id UUID,                 -- Bank tujuan transfer
  transfer_date DATE,                   -- Tanggal transfer
  transfer_amount NUMERIC(15, 2),       -- Jumlah transfer
  sender_name TEXT,                     -- Nama pengirim
  notes TEXT,
  verified_by UUID,                     -- Admin yang verifikasi
  verified_at TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ
);
```

### Updated Tables

#### **payments** (added columns)
```sql
ALTER TABLE payments ADD COLUMN payment_proof_url TEXT;
ALTER TABLE payments ADD COLUMN verified_by UUID;
ALTER TABLE payments ADD COLUMN verified_at TIMESTAMPTZ;
```

#### **orders** (added columns)
```sql
ALTER TABLE orders ADD COLUMN payment_instructions TEXT;
ALTER TABLE orders ADD COLUMN payment_deadline TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN bank_account_id UUID;
```

### Updated Enums

#### **payment_status**
```sql
-- Added new status: 'pending_verification'
'initiated' | 'pending_verification' | 'succeeded' | 'failed' | 'refunded'
```

---

## 🔐 ROW LEVEL SECURITY

### bank_accounts Policies:
- ✅ Anyone can view active bank accounts
- ✅ Only admins can manage bank accounts

### payment_proofs Policies:
- ✅ Users can view own payment proofs
- ✅ Users can upload payment proofs
- ✅ Sellers can view proofs for their orders
- ✅ Admins can view all proofs
- ✅ Admins can verify proofs

---

## 🚀 API FUNCTIONS

### Bank Account Functions

#### **getBankAccounts()**
Get semua active bank accounts.

```typescript
const { data, error } = await getBankAccounts();
// Returns: BankAccount[]
```

**Usage:**
- Display di checkout page
- Buyer pilih bank untuk transfer

---

### Payment Flow Functions

#### **createPaymentRecord(orderId, bankAccountId?)**
Create payment record dengan instruksi transfer.

```typescript
const { data, error } = await createPaymentRecord(orderId, bankAccountId);
```

**What it does:**
- Set payment deadline (24 jam dari sekarang)
- Generate payment instructions
- Link bank account to order
- Create payment record (status: 'initiated')

**Returns:** `Payment`

---

#### **uploadPaymentProof(proofData)**
Upload bukti transfer oleh buyer.

```typescript
const proofData: UploadPaymentProofData = {
  payment_id: 'payment-uuid',
  order_id: 'order-uuid',
  image_url: 'https://storage.../bukti-transfer.jpg',
  bank_account_id: 'bank-uuid',
  transfer_date: '2025-11-08',
  transfer_amount: 25000000,
  sender_name: 'John Doe',
  notes: 'Transfer via m-banking'
};

const { data, error } = await uploadPaymentProof(proofData);
```

**What it does:**
- Insert payment_proofs record
- Update payment status → 'pending_verification'
- Update payment_proof_url
- Send notification to buyer (bukti diunggah)
- Send notification to seller (menunggu verifikasi)

**Returns:** `PaymentProof`

---

#### **verifyPaymentProof(proofId, approved, notes?)**
Admin verify payment proof.

```typescript
// Approve payment
const { data, error } = await verifyPaymentProof(proofId, true, 'Payment verified');

// Reject payment
const { data, error } = await verifyPaymentProof(proofId, false, 'Invalid receipt');
```

**What it does (if approved):**
- Mark proof as verified
- Update payment → 'succeeded'
- Update order → 'paid'
- Create escrow (status: 'held')
- Send notification to buyer (terverifikasi)

**What it does (if rejected):**
- Mark proof as verified but rejected
- Update payment → 'failed'
- Send notification to buyer (ditolak)

**Returns:** `PaymentProof`

---

#### **getPaymentProofsForOrder(orderId)**
Get all payment proofs for specific order.

```typescript
const { data, error } = await getPaymentProofsForOrder(orderId);
// Returns: PaymentProof[]
```

---

#### **getPendingPaymentProofs(options?)**
Get pending payment proofs (belum diverifikasi).

```typescript
const { data, count, totalPages } = await getPendingPaymentProofs({
  page: 1,
  limit: 20
});
// Returns: PaymentProof[] with pagination
```

**Usage:**
- Admin dashboard
- Show list of proofs waiting verification

---

## 📋 PAYMENT FLOW

### **Complete Flow:**

```
1. BUYER CREATES ORDER
   ↓
   Status: pending

2. SYSTEM CREATES PAYMENT RECORD
   ↓
   - Set deadline (24 hours)
   - Generate instructions
   - Link bank account
   Status: initiated

3. BUYER TRANSFERS TO BANK
   ↓
   (External - outside system)

4. BUYER UPLOADS PROOF
   ↓
   - Upload image
   - Fill transfer details
   Status: pending_verification

5. ADMIN VERIFIES PROOF
   ↓
   If APPROVED:
     - Payment: succeeded
     - Order: paid
     - Create escrow (held)
     - Notify buyer & seller

   If REJECTED:
     - Payment: failed
     - Notify buyer to re-upload
     Status: failed

6. SELLER PROCESSES ORDER
   ↓
   Order: processing

7. ORDER COMPLETED
   ↓
   - Buyer confirms receipt
   - Admin releases escrow
   Order: completed
   Escrow: released
```

---

## 🎨 UI FLOW (To Implement)

### **1. Checkout Page** (`/checkout/:orderId`)

**Display:**
- Order summary (item, quantity, total)
- Select bank account (dropdown)
- Payment instructions
- Deadline countdown

**Bank Account Display:**
```
┌─────────────────────────────────────┐
│  Transfer ke salah satu rekening:   │
│                                     │
│  ○ Bank BCA                         │
│    1234567890                       │
│    a.n. PT Ternakindo Indonesia     │
│                                     │
│  ○ Bank Mandiri                     │
│    9876543210                       │
│    a.n. PT Ternakindo Indonesia     │
│                                     │
│  ○ Bank BRI                         │
│    5555666677                       │
│    a.n. PT Ternakindo Indonesia     │
└─────────────────────────────────────┘

Total: Rp 25.000.000
PENTING: Transfer dengan nominal TEPAT

Batas Waktu: 23:45:12 (countdown)

[Saya Sudah Transfer →]
```

---

### **2. Upload Proof Page** (`/orders/:id/upload-proof`)

**Form Fields:**
- Image upload (drag & drop or browse)
- Bank tujuan (dropdown - pre-selected dari checkout)
- Tanggal transfer (date picker)
- Jumlah transfer (auto-filled dari order total)
- Nama pengirim (text input)
- Catatan (textarea - optional)

**Validations:**
- Image required (JPG, PNG, max 5MB)
- Transfer date ≤ today
- Transfer amount = order total (show warning if different)

**Preview:**
```
┌─────────────────────────────────────┐
│  Upload Bukti Transfer              │
│                                     │
│  [📷 Drag image or click to browse]│
│                                     │
│  Bank Tujuan: Bank BCA *            │
│  [Dropdown: Bank BCA ▼]             │
│                                     │
│  Tanggal Transfer: *                │
│  [📅 08/11/2025]                    │
│                                     │
│  Jumlah Transfer: *                 │
│  [Rp 25.000.000]                    │
│                                     │
│  Nama Pengirim: *                   │
│  [John Doe_________]                │
│                                     │
│  Catatan:                           │
│  [Transfer via BCA Mobile___]       │
│                                     │
│  [Batal]  [Upload Bukti →]         │
└─────────────────────────────────────┘
```

---

### **3. Order Detail Page** (`/orders/:id`)

**Status Timeline:**
```
✓ Pesanan Dibuat          08 Nov 10:00
↓
⏳ Menunggu Pembayaran     08 Nov 10:01
   [Upload Bukti Transfer]
↓
⏳ Verifikasi Pembayaran   08 Nov 11:30
   (Bukti sedang diverifikasi)
↓
✓ Pembayaran Terverifikasi 08 Nov 12:00
↓
⏳ Pesanan Diproses        08 Nov 12:05
↓
✓ Pesanan Selesai         10 Nov 14:00
```

**Payment Proof Section:**
```
┌─────────────────────────────────────┐
│  Bukti Pembayaran                   │
│                                     │
│  [🖼️ Image thumbnail]               │
│                                     │
│  Bank: Bank BCA                     │
│  Rekening: 1234567890               │
│  Tanggal: 08 Nov 2025               │
│  Jumlah: Rp 25.000.000             │
│  Pengirim: John Doe                 │
│                                     │
│  Status: ✓ Terverifikasi            │
│  Diverifikasi oleh: Admin           │
│  Pada: 08 Nov 2025 12:00           │
└─────────────────────────────────────┘
```

---

### **4. Admin Verification Page** (`/admin/payments/pending`)

**Table View:**
```
┌───────────────────────────────────────────────────────────┐
│ Pending Payment Verifications                             │
├────────────┬─────────────┬───────────┬──────────┬─────────┤
│ Order ID   │ Buyer       │ Amount    │ Uploaded │ Action  │
├────────────┼─────────────┼───────────┼──────────┼─────────┤
│ #ORD-001   │ john@...    │ Rp 25M    │ 2h ago   │ [View]  │
│ #ORD-002   │ jane@...    │ Rp 15M    │ 5h ago   │ [View]  │
└────────────┴─────────────┴───────────┴──────────┴─────────┘
```

**Detail Modal:**
```
┌─────────────────────────────────────────────────┐
│  Verify Payment Proof                           │
│                                                 │
│  Order: #ORD-001                                │
│  Buyer: john@example.com                        │
│  Total: Rp 25.000.000                          │
│                                                 │
│  ┌─────────────────────────────┐               │
│  │  [Payment proof image]      │               │
│  │  [Fullsize view ↗]          │               │
│  └─────────────────────────────┘               │
│                                                 │
│  Transfer Details:                              │
│  • Bank: Bank BCA (1234567890)                 │
│  • Date: 08 Nov 2025                           │
│  • Amount: Rp 25.000.000 ✓                     │
│  • Sender: John Doe                            │
│  • Notes: Transfer via BCA Mobile              │
│                                                 │
│  Verification Notes (optional):                 │
│  [_________________________________]            │
│                                                 │
│  [✗ Reject]  [✓ Approve Payment]              │
└─────────────────────────────────────────────────┘
```

---

## 🧪 TESTING GUIDE

### **1. Setup Bank Accounts**

Bank accounts sudah di-seed saat migration. Verify:

```sql
SELECT * FROM bank_accounts WHERE is_active = true;
```

Expected: 3 bank accounts (BCA, Mandiri, BRI)

---

### **2. Test Complete Flow**

#### **Step 1: Create Order**
```typescript
const { data: order } = await createOrder({
  buyer_id: 'buyer-uuid',
  listing_id: 'listing-uuid',
  quantity: 1,
  payment_method: 'bank_transfer'
});
```

#### **Step 2: Get Bank Accounts**
```typescript
const { data: banks } = await getBankAccounts();
// Display untuk buyer pilih bank
```

#### **Step 3: Create Payment Record**
```typescript
const { data: payment } = await createPaymentRecord(
  order.id,
  banks[0].id  // Bank BCA
);

// Check order updated
const { data: updatedOrder } = await getOrder(order.id);
console.log(updatedOrder.payment_instructions);
console.log(updatedOrder.payment_deadline);
```

#### **Step 4: Upload Payment Proof**
```typescript
// Buyer uploads image to storage first
const imageUrl = 'https://storage.supabase.co/.../bukti-transfer.jpg';

const { data: proof } = await uploadPaymentProof({
  payment_id: payment.id,
  order_id: order.id,
  image_url: imageUrl,
  bank_account_id: banks[0].id,
  transfer_date: '2025-11-08',
  transfer_amount: order.total_amount,
  sender_name: 'John Doe',
  notes: 'Transfer via BCA Mobile'
});

// Check payment updated
const { data: payments } = await getPaymentsForOrder(order.id);
console.log(payments[0].status); // 'pending_verification'
```

#### **Step 5: Admin Verifies Payment**
```typescript
// Get pending proofs
const { data: pendingProofs } = await getPendingPaymentProofs();
console.log(pendingProofs.length); // Should include our proof

// Approve payment
const { data: verifiedProof } = await verifyPaymentProof(
  proof.id,
  true,  // approved
  'Payment verified successfully'
);

// Check order updated
const { data: paidOrder } = await getOrder(order.id);
console.log(paidOrder.status); // 'paid'
console.log(paidOrder.escrow_id); // escrow UUID

// Check escrow created
const { data: escrows } = await supabase
  .from('escrows')
  .select('*')
  .eq('order_id', order.id);
console.log(escrows[0].status); // 'held'
```

---

### **3. Test Rejection Flow**

```typescript
// Reject payment
const { data: rejectedProof } = await verifyPaymentProof(
  proof.id,
  false,  // rejected
  'Transfer amount does not match. Please upload correct proof.'
);

// Check payment failed
const { data: payments } = await getPaymentsForOrder(order.id);
console.log(payments[0].status); // 'failed'

// Buyer can upload new proof
// (repeat Step 4 with correct details)
```

---

## 📦 FILES CREATED/MODIFIED

### Database
- ✅ `supabase/migrations/add_manual_payment_system.sql` (NEW)
  - Created: bank_accounts, payment_proofs tables
  - Updated: payments, orders tables
  - Added RLS policies

### Code
- ✅ `src/lib/types.ts` (UPDATED)
  - Added: BankAccount, PaymentProof, UploadPaymentProofData interfaces
  - Updated: PaymentStatus enum (added 'pending_verification')
  - Updated: Order interface (added payment fields)

- ✅ `src/lib/api/marketplace.ts` (UPDATED)
  - Added 6 new functions:
    - getBankAccounts()
    - createPaymentRecord()
    - uploadPaymentProof()
    - verifyPaymentProof()
    - getPaymentProofsForOrder()
    - getPendingPaymentProofs()

### Removed
- ❌ `supabase/functions/payment-create-intent/` (DELETED)
- ❌ `supabase/functions/payment-webhook/` (DELETED)

### Documentation
- ✅ `MARKETPLACE_MANUAL_PAYMENT.md` (this file)

---

## 🎯 ACCEPTANCE CRITERIA

| Criteria | Status | Notes |
|----------|--------|-------|
| Bank accounts can be configured | ✅ PASS | 3 default banks seeded |
| Buyer can see payment instructions | ✅ PASS | Generated on payment create |
| Buyer can upload payment proof | ✅ PASS | API function ready |
| Admin can view pending proofs | ✅ PASS | Pagination support |
| Admin can approve payments | ✅ PASS | Creates escrow on approve |
| Admin can reject payments | ✅ PASS | Notifies buyer |
| Order status updates correctly | ✅ PASS | pending → paid flow |
| Escrow created on verification | ✅ PASS | Auto-created |
| Notifications sent | ✅ PASS | Buyer + seller notified |
| RLS policies protect data | ✅ PASS | Tested |
| Build successful | ✅ PASS | No errors |

**Overall Status:** ✅ **COMPLETE**

---

## 🔄 MIGRATION FROM STRIPE

### **What Changed:**
1. **Removed:**
   - Stripe API integration
   - Payment intent creation
   - Webhook processing
   - Automatic payment capture

2. **Added:**
   - Bank account management
   - Payment proof upload
   - Manual verification workflow
   - Admin approval system

3. **Workflow Change:**
   ```
   OLD (Stripe):
   Order → Create PI → Buyer pays → Webhook → Auto-verify → Paid

   NEW (Manual):
   Order → Show banks → Buyer transfers → Upload proof →
   Admin verifies → Paid
   ```

### **Benefits:**
- ✅ No payment gateway fees
- ✅ Works with Indonesian banks
- ✅ No international account needed
- ✅ Full control over verification
- ✅ Suitable for local market

### **Trade-offs:**
- ⏳ Manual verification required (not instant)
- ⏳ Admin overhead
- ⏳ Buyer must upload proof manually

---

## 🚀 NEXT STEPS

### **Phase 2: UI Implementation**

1. **Checkout Page:**
   - Display bank accounts
   - Show payment instructions
   - Countdown timer for deadline

2. **Upload Proof Page:**
   - Image upload with preview
   - Form for transfer details
   - Validation

3. **Order Detail Page:**
   - Show payment proof
   - Display verification status
   - Timeline of payment process

4. **Admin Verification Dashboard:**
   - List pending proofs
   - Image viewer
   - Approve/reject interface
   - Bulk actions (optional)

5. **Notifications:**
   - Real-time updates
   - Email notifications (optional)
   - SMS notifications (optional)

---

## 💡 BUSINESS RULES

### **Payment Deadline:**
- Default: 24 hours from order creation
- Configurable per order
- Auto-cancel if not paid (optional enhancement)

### **Proof Verification:**
- Only admins can verify
- Must provide verification notes
- Approved → creates escrow automatically
- Rejected → buyer can re-upload

### **Transfer Amount:**
- Must match order total exactly
- Show warning if different
- Admin can override if needed

### **Security:**
- Payment proofs are private
- Only buyer, seller, admin can view
- RLS enforced on all operations

---

## 📞 SUPPORT

### Common Issues:

**Q: Buyer can't see bank accounts**
- Check: `is_active = true` in bank_accounts
- Verify RLS policy allows authenticated users

**Q: Upload proof fails**
- Check: User is authenticated
- Verify: Image URL is valid and accessible
- Check: payment_id and order_id are correct

**Q: Admin can't verify proof**
- Check: User has admin role
- Verify: proof exists and not already verified
- Check RLS policy for admins

**Q: Escrow not created after verification**
- Check: Approval was true (not false)
- Verify: Order exists and status updated
- Check escrow table for errors

---

**Implementation Date:** November 8, 2025
**Version:** 2.0.0 (Manual Payment)
**Status:** ✅ Complete & Tested
