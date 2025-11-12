/*
  # Create Marketplace Core Tables

  1. New Enums
    - sale_type: 'sell_now', 'consignment'
    - order_status: 'pending', 'paid', 'processing', 'completed', 'cancelled', 'refunded'
    - payment_status: 'initiated', 'succeeded', 'failed', 'refunded'
    - escrow_status: 'held', 'released', 'refunded'
    - listing_status: 'draft', 'published', 'archived'

  2. New Tables
    - listings: Marketplace product listings
    - orders: Customer orders
    - order_items: Line items for orders
    - payments: Payment transaction records
    - escrows: Escrow holdings for secure transactions
    - refunds: Refund transaction records

  3. Indexes
    - Fast lookups on seller_id, buyer_id, listing_id, status fields
    - Performance indexes for common queries

  4. Triggers
    - Auto-update updated_at timestamps

  5. Security
    - RLS policies for each table
    - Seller can manage their listings
    - Buyers can view their orders
    - Admin can view all transactions
*/

-- Create enums
CREATE TYPE sale_type AS ENUM ('sell_now', 'consignment');
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'processing', 'completed', 'cancelled', 'refunded');
CREATE TYPE payment_status AS ENUM ('initiated', 'succeeded', 'failed', 'refunded');
CREATE TYPE escrow_status AS ENUM ('held', 'released', 'refunded');
CREATE TYPE listing_status AS ENUM ('draft', 'published', 'archived');

-- Create listings table
CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  livestock_id UUID REFERENCES livestock(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  price_idr NUMERIC(15, 2) NOT NULL DEFAULT 0,
  price_currency TEXT DEFAULT 'IDR',
  price_minor INTEGER GENERATED ALWAYS AS (CAST(price_idr * 100 AS INTEGER)) STORED,
  stock INTEGER NOT NULL DEFAULT 1,
  sale_type sale_type NOT NULL DEFAULT 'sell_now',
  status listing_status NOT NULL DEFAULT 'draft',
  images TEXT[],
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_price CHECK (price_idr >= 0),
  CONSTRAINT positive_stock CHECK (stock >= 0)
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_amount NUMERIC(15, 2) NOT NULL,
  currency TEXT DEFAULT 'IDR',
  status order_status NOT NULL DEFAULT 'pending',
  payment_method TEXT,
  payment_provider_id TEXT,
  escrow_id UUID,
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_quantity CHECK (quantity > 0),
  CONSTRAINT positive_amount CHECK (total_amount >= 0)
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  price NUMERIC(15, 2) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  subtotal NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_price CHECK (price >= 0),
  CONSTRAINT positive_quantity CHECK (quantity > 0),
  CONSTRAINT positive_subtotal CHECK (subtotal >= 0)
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_event TEXT,
  amount NUMERIC(15, 2) NOT NULL,
  currency TEXT DEFAULT 'IDR',
  status payment_status NOT NULL DEFAULT 'initiated',
  raw_payload JSONB,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_amount CHECK (amount >= 0)
);

-- Create escrows table
CREATE TABLE IF NOT EXISTS escrows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE UNIQUE,
  amount NUMERIC(15, 2) NOT NULL,
  currency TEXT DEFAULT 'IDR',
  status escrow_status NOT NULL DEFAULT 'held',
  release_timestamp TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_amount CHECK (amount >= 0)
);

-- Create refunds table
CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  amount NUMERIC(15, 2) NOT NULL,
  reason TEXT,
  status payment_status NOT NULL DEFAULT 'initiated',
  provider_refund_id TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT positive_amount CHECK (amount >= 0)
);

-- Add foreign key for escrow_id in orders (after escrows table exists)
ALTER TABLE orders ADD CONSTRAINT fk_orders_escrow FOREIGN KEY (escrow_id) REFERENCES escrows(id) ON DELETE SET NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_sale_type ON listings(sale_type);
CREATE INDEX IF NOT EXISTS idx_listings_created_at ON listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_livestock_id ON listings(livestock_id);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_listing_id ON orders(listing_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_escrow_id ON orders(escrow_id);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_listing_id ON order_items(listing_id);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON payments(provider);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_escrows_order_id ON escrows(order_id);
CREATE INDEX IF NOT EXISTS idx_escrows_status ON escrows(status);

CREATE INDEX IF NOT EXISTS idx_refunds_payment_id ON refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON refunds(status);

-- Create triggers for updated_at
CREATE TRIGGER set_listings_updated_at
  BEFORE UPDATE ON listings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_escrows_updated_at
  BEFORE UPDATE ON escrows
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Enable Row Level Security
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;

-- RLS Policies for listings
CREATE POLICY "Public can view published listings"
  ON listings FOR SELECT
  TO authenticated
  USING (status = 'published');

CREATE POLICY "Sellers can view own listings"
  ON listings FOR SELECT
  TO authenticated
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can create listings"
  ON listings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update own listings"
  ON listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete own listings"
  ON listings FOR DELETE
  TO authenticated
  USING (auth.uid() = seller_id);

CREATE POLICY "Admins can view all listings"
  ON listings FOR SELECT
  TO authenticated
  USING (is_admin());

-- RLS Policies for orders
CREATE POLICY "Buyers can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can view orders for their listings"
  ON orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = orders.listing_id
      AND listings.seller_id = auth.uid()
    )
  );

CREATE POLICY "Buyers can create orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Buyers can update own orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Sellers can update orders for their listings"
  ON orders FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = orders.listing_id
      AND listings.seller_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = orders.listing_id
      AND listings.seller_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can update all orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- RLS Policies for order_items
CREATE POLICY "Users can view order items for their orders"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND (orders.buyer_id = auth.uid() OR is_admin())
    )
  );

CREATE POLICY "System can insert order items"
  ON order_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.buyer_id = auth.uid()
    )
  );

-- RLS Policies for payments
CREATE POLICY "Users can view payments for their orders"
  ON payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payments.order_id
      AND orders.buyer_id = auth.uid()
    ) OR is_admin()
  );

CREATE POLICY "System can insert payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- RLS Policies for escrows
CREATE POLICY "Users can view escrows for their orders"
  ON escrows FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = escrows.order_id
      AND (orders.buyer_id = auth.uid() OR 
           EXISTS (
             SELECT 1 FROM listings
             WHERE listings.id = orders.listing_id
             AND listings.seller_id = auth.uid()
           ))
    ) OR is_admin()
  );

CREATE POLICY "System can insert escrows"
  ON escrows FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update escrows"
  ON escrows FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- RLS Policies for refunds
CREATE POLICY "Users can view refunds for their payments"
  ON refunds FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM payments p
      JOIN orders o ON p.order_id = o.id
      WHERE p.id = refunds.payment_id
      AND o.buyer_id = auth.uid()
    ) OR is_admin()
  );

CREATE POLICY "Admins can insert refunds"
  ON refunds FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update refunds"
  ON refunds FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Add comments for documentation
COMMENT ON TABLE listings IS 'Marketplace product listings created by sellers';
COMMENT ON TABLE orders IS 'Customer orders for marketplace listings';
COMMENT ON TABLE order_items IS 'Line items within orders';
COMMENT ON TABLE payments IS 'Payment transactions processed via payment gateway';
COMMENT ON TABLE escrows IS 'Escrow holdings for secure transactions';
COMMENT ON TABLE refunds IS 'Refund transactions for payments';

COMMENT ON COLUMN listings.sale_type IS 'Type of sale: sell_now (direct sale) or consignment (titip pemeliharaan)';
COMMENT ON COLUMN listings.price_minor IS 'Price in minor currency units (cents) - auto-calculated from price_idr';
COMMENT ON COLUMN orders.payment_provider_id IS 'External payment provider transaction ID (e.g., Stripe payment intent ID)';
COMMENT ON COLUMN payments.raw_payload IS 'Raw webhook payload from payment provider';
COMMENT ON COLUMN escrows.release_timestamp IS 'When the escrow was released to seller';