/*
  # Add Manual Payment System (Bank Transfer)

  1. New Tables
    - bank_accounts: Platform bank accounts for receiving payments
    - payment_proofs: Customer upload bukti transfer
  
  2. Updates
    - Add payment_proof_url to payments table
    - Add payment_instructions to orders table
    - Update payment workflow for manual verification

  3. Changes
    - Remove Stripe-specific fields
    - Add manual payment fields
    - Add payment verification workflow
*/

-- Create bank_accounts table for platform
CREATE TABLE IF NOT EXISTS bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  branch TEXT,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create payment_proofs table
CREATE TABLE IF NOT EXISTS payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bank_account_id UUID REFERENCES bank_accounts(id) ON DELETE SET NULL,
  transfer_date DATE,
  transfer_amount NUMERIC(15, 2),
  sender_name TEXT,
  notes TEXT,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  verification_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_amount CHECK (transfer_amount >= 0)
);

-- Add columns to payments table for manual payment
ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_proof_url TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

-- Add columns to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_instructions TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_deadline TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS bank_account_id UUID REFERENCES bank_accounts(id) ON DELETE SET NULL;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bank_accounts_is_active ON bank_accounts(is_active);
CREATE INDEX IF NOT EXISTS idx_payment_proofs_payment_id ON payment_proofs(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_proofs_order_id ON payment_proofs(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_proofs_uploaded_by ON payment_proofs(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_payment_proofs_verified_by ON payment_proofs(verified_by);

-- Create trigger for bank_accounts
CREATE TRIGGER set_bank_accounts_updated_at
  BEFORE UPDATE ON bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Enable RLS
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_proofs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for bank_accounts
CREATE POLICY "Anyone can view active bank accounts"
  ON bank_accounts FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage bank accounts"
  ON bank_accounts FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- RLS Policies for payment_proofs
CREATE POLICY "Users can view own payment proofs"
  ON payment_proofs FOR SELECT
  TO authenticated
  USING (uploaded_by = auth.uid());

CREATE POLICY "Users can upload payment proofs"
  ON payment_proofs FOR INSERT
  TO authenticated
  WITH CHECK (uploaded_by = auth.uid());

CREATE POLICY "Sellers can view proofs for their orders"
  ON payment_proofs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN listings l ON o.listing_id = l.id
      WHERE o.id = payment_proofs.order_id
      AND l.seller_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all payment proofs"
  ON payment_proofs FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can verify payment proofs"
  ON payment_proofs FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Insert default bank accounts (example)
INSERT INTO bank_accounts (bank_name, account_number, account_holder_name, is_active) VALUES
  ('Bank Central Asia (BCA)', '1234567890', 'PT Ternakindo Indonesia', true),
  ('Bank Mandiri', '9876543210', 'PT Ternakindo Indonesia', true),
  ('Bank Rakyat Indonesia (BRI)', '5555666677', 'PT Ternakindo Indonesia', true)
ON CONFLICT DO NOTHING;

-- Update payment status enum to include 'pending_verification'
DO $$ BEGIN
  ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'pending_verification';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Comments
COMMENT ON TABLE bank_accounts IS 'Platform bank accounts for receiving manual payments';
COMMENT ON TABLE payment_proofs IS 'Customer upload bukti transfer for payment verification';
COMMENT ON COLUMN payment_proofs.image_url IS 'URL to uploaded payment proof image';
COMMENT ON COLUMN payment_proofs.verified_by IS 'Admin who verified the payment';
COMMENT ON COLUMN orders.payment_deadline IS 'Deadline for customer to complete payment (default 24 hours)';
COMMENT ON COLUMN orders.bank_account_id IS 'Selected bank account for this order payment';