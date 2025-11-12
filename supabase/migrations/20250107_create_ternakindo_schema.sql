/*
  # Ternakindo Smart Livestock System - Database Schema

  ## Overview
  Sistem database lengkap untuk manajemen peternakan cerdas berbasis IoT.

  ## Tables Created
  1. profiles - User profiles dengan role management
  2. livestock - Data ternak (sapi, kambing, dll)
  3. health_records - Riwayat kesehatan dan vaksinasi ternak
  4. iot_devices - Perangkat IoT sensor
  5. iot_logs - Log data sensor real-time
  6. feed_schedules - Jadwal pemberian pakan
  7. notifications - Sistem notifikasi otomatis

  ## Security
  - Row Level Security (RLS) enabled pada semua tabel
  - Policies disesuaikan dengan role user
  - Authentication required untuk semua operasi

  ## Features
  - Relasi foreign key antar tabel
  - Indexes untuk performa optimal
  - Timestamp otomatis (created_at, updated_at)
  - Constraints untuk data integrity
*/

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'peternak' CHECK (role IN ('admin', 'peternak', 'teknisi', 'operator_iot')),
  phone text,
  address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS Policies for profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Anyone can insert their profile on signup"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Index for profiles
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- ============================================================================
-- 2. LIVESTOCK TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS livestock (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL,
  jenis_kelamin text NOT NULL CHECK (jenis_kelamin IN ('jantan', 'betina')),
  spesies text NOT NULL,
  tanggal_lahir date,
  berat_badan numeric(8, 2),
  status_kesehatan text DEFAULT 'sehat' CHECK (status_kesehatan IN ('sehat', 'sakit', 'karantina', 'mati')),
  lokasi_kandang text NOT NULL,
  foto_url text,
  peternak_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS Policies for livestock
ALTER TABLE livestock ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all livestock"
  ON livestock FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Peternak can insert own livestock"
  ON livestock FOR INSERT
  TO authenticated
  WITH CHECK (
    peternak_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  );

CREATE POLICY "Peternak can update own livestock"
  ON livestock FOR UPDATE
  TO authenticated
  USING (
    peternak_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  )
  WITH CHECK (
    peternak_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  );

CREATE POLICY "Admin can delete livestock"
  ON livestock FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Indexes for livestock
CREATE INDEX IF NOT EXISTS idx_livestock_peternak ON livestock(peternak_id);
CREATE INDEX IF NOT EXISTS idx_livestock_status ON livestock(status_kesehatan);
CREATE INDEX IF NOT EXISTS idx_livestock_lokasi ON livestock(lokasi_kandang);

-- ============================================================================
-- 3. HEALTH_RECORDS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS health_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  livestock_id uuid NOT NULL REFERENCES livestock(id) ON DELETE CASCADE,
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  jenis_pemeriksaan text NOT NULL,
  diagnosa text,
  tindakan text,
  obat_diberikan text,
  biaya numeric(12, 2),
  teknisi_id uuid REFERENCES profiles(id),
  catatan text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS Policies for health_records
ALTER TABLE health_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view health records"
  ON health_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM livestock l
      WHERE l.id = health_records.livestock_id
      AND (l.peternak_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi')))
    )
  );

CREATE POLICY "Teknisi can insert health records"
  ON health_records FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  );

CREATE POLICY "Teknisi can update health records"
  ON health_records FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'teknisi'))
  );

-- Indexes for health_records
CREATE INDEX IF NOT EXISTS idx_health_livestock ON health_records(livestock_id);
CREATE INDEX IF NOT EXISTS idx_health_tanggal ON health_records(tanggal);

-- ============================================================================
-- 4. IOT_DEVICES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS iot_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text UNIQUE NOT NULL,
  nama_device text NOT NULL,
  tipe_sensor text[] NOT NULL DEFAULT '{}',
  lokasi text NOT NULL,
  status_online boolean DEFAULT false,
  last_ping timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS Policies for iot_devices
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all devices"
  ON iot_devices FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Operator IoT can manage devices"
  ON iot_devices FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'operator_iot'))
  );

CREATE POLICY "Operator IoT can update devices"
  ON iot_devices FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'operator_iot'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'operator_iot'))
  );

CREATE POLICY "Admin can delete devices"
  ON iot_devices FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Indexes for iot_devices
CREATE INDEX IF NOT EXISTS idx_iot_device_id ON iot_devices(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_status ON iot_devices(status_online);
CREATE INDEX IF NOT EXISTS idx_iot_lokasi ON iot_devices(lokasi);

-- ============================================================================
-- 5. IOT_LOGS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS iot_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL,
  suhu numeric(5, 2),
  kelembapan numeric(5, 2),
  pakan_kg numeric(8, 2),
  air_liter numeric(8, 2),
  waktu timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- RLS Policies for iot_logs
ALTER TABLE iot_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all iot logs"
  ON iot_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can insert iot logs"
  ON iot_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Indexes for iot_logs
CREATE INDEX IF NOT EXISTS idx_iot_logs_device ON iot_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_logs_waktu ON iot_logs(waktu DESC);
CREATE INDEX IF NOT EXISTS idx_iot_logs_device_waktu ON iot_logs(device_id, waktu DESC);

-- ============================================================================
-- 6. FEED_SCHEDULES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS feed_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  livestock_id uuid NOT NULL REFERENCES livestock(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  waktu_pemberian time NOT NULL,
  jumlah_pakan numeric(8, 2) NOT NULL,
  jenis_pakan text,
  status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'skipped')),
  catatan text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS Policies for feed_schedules
ALTER TABLE feed_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view feed schedules"
  ON feed_schedules FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM livestock l
      WHERE l.id = feed_schedules.livestock_id
      AND (l.peternak_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin')))
    )
  );

CREATE POLICY "Users can manage feed schedules"
  ON feed_schedules FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM livestock l
      WHERE l.id = feed_schedules.livestock_id
      AND (l.peternak_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin')))
    )
  );

CREATE POLICY "Users can update feed schedules"
  ON feed_schedules FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM livestock l
      WHERE l.id = feed_schedules.livestock_id
      AND (l.peternak_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin')))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM livestock l
      WHERE l.id = feed_schedules.livestock_id
      AND (l.peternak_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin')))
    )
  );

CREATE POLICY "Admin can delete feed schedules"
  ON feed_schedules FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Indexes for feed_schedules
CREATE INDEX IF NOT EXISTS idx_feed_livestock ON feed_schedules(livestock_id);
CREATE INDEX IF NOT EXISTS idx_feed_tanggal ON feed_schedules(tanggal);
CREATE INDEX IF NOT EXISTS idx_feed_status ON feed_schedules(status);

-- ============================================================================
-- 7. NOTIFICATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  judul text NOT NULL,
  pesan text NOT NULL,
  tipe text NOT NULL CHECK (tipe IN ('info', 'warning', 'error', 'success')),
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- RLS Policies for notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_profiles_updated_at') THEN
    CREATE TRIGGER update_profiles_updated_at
      BEFORE UPDATE ON profiles
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_livestock_updated_at') THEN
    CREATE TRIGGER update_livestock_updated_at
      BEFORE UPDATE ON livestock
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_health_records_updated_at') THEN
    CREATE TRIGGER update_health_records_updated_at
      BEFORE UPDATE ON health_records
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_iot_devices_updated_at') THEN
    CREATE TRIGGER update_iot_devices_updated_at
      BEFORE UPDATE ON iot_devices
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_feed_schedules_updated_at') THEN
    CREATE TRIGGER update_feed_schedules_updated_at
      BEFORE UPDATE ON feed_schedules
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- ============================================================================
-- SAMPLE DATA (Optional - Comment out if not needed)
-- ============================================================================

-- Note: Actual user IDs will be created during registration
-- This section can be used after first user is created

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Verify tables
SELECT
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND table_name IN ('profiles', 'livestock', 'health_records', 'iot_devices', 'iot_logs', 'feed_schedules', 'notifications')
ORDER BY table_name;
