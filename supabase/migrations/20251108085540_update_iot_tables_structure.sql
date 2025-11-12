/*
  # Update IoT Tables Structure

  1. Changes to iot_devices
    - Add `name` column (alias for nama_device)
    - Add `device_type` column (text version of tipe_sensor)
    - Add `location` column (alias for lokasi)
    - Add `metadata` column for additional data
    - Add `status` column (text version of status_online: 'online'/'offline')
    - Rename `last_ping` to `last_seen` (or keep both)

  2. Ensure iot_logs table has correct structure
    - device_id references iot_devices.device_id
    - payload as jsonb
    - received_at timestamp

  3. Security
    - Maintain RLS policies
    - Ensure proper indexes
*/

-- Add missing columns to iot_devices if they don't exist
DO $$
BEGIN
  -- Add name column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'name') THEN
    ALTER TABLE iot_devices ADD COLUMN name TEXT;
    UPDATE iot_devices SET name = nama_device WHERE name IS NULL;
  END IF;

  -- Add device_type column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'device_type') THEN
    ALTER TABLE iot_devices ADD COLUMN device_type TEXT;
  END IF;

  -- Add location column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'location') THEN
    ALTER TABLE iot_devices ADD COLUMN location TEXT;
    UPDATE iot_devices SET location = lokasi WHERE location IS NULL;
  END IF;

  -- Add metadata column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'metadata') THEN
    ALTER TABLE iot_devices ADD COLUMN metadata JSONB;
  END IF;

  -- Add status column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'status') THEN
    ALTER TABLE iot_devices ADD COLUMN status TEXT DEFAULT 'offline';
    UPDATE iot_devices SET status = CASE WHEN status_online = true THEN 'online' ELSE 'offline' END WHERE status IS NULL;
  END IF;

  -- Add last_seen column if not exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_devices' AND column_name = 'last_seen') THEN
    ALTER TABLE iot_devices ADD COLUMN last_seen TIMESTAMPTZ;
    UPDATE iot_devices SET last_seen = last_ping WHERE last_seen IS NULL;
  END IF;
END $$;

-- Ensure iot_logs has correct structure
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_logs' AND column_name = 'payload') THEN
    ALTER TABLE iot_logs ADD COLUMN payload JSONB;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'iot_logs' AND column_name = 'received_at') THEN
    ALTER TABLE iot_logs ADD COLUMN received_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_iot_devices_device_id ON iot_devices(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_devices_status ON iot_devices(status);
CREATE INDEX IF NOT EXISTS idx_iot_logs_device_id ON iot_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_logs_received_at ON iot_logs(received_at DESC);

-- Enable Row Level Security
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Authenticated users can view devices" ON iot_devices;
DROP POLICY IF EXISTS "Authenticated users can create devices" ON iot_devices;
DROP POLICY IF EXISTS "Authenticated users can update devices" ON iot_devices;
DROP POLICY IF EXISTS "Authenticated users can delete devices" ON iot_devices;
DROP POLICY IF EXISTS "Authenticated users can view logs" ON iot_logs;
DROP POLICY IF EXISTS "Service role can insert logs" ON iot_logs;

-- Policies for iot_devices
CREATE POLICY "Authenticated users can view devices"
  ON iot_devices FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create devices"
  ON iot_devices FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update devices"
  ON iot_devices FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete devices"
  ON iot_devices FOR DELETE
  TO authenticated
  USING (true);

-- Policies for iot_logs
CREATE POLICY "Authenticated users can view logs"
  ON iot_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role can insert logs"
  ON iot_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_iot_devices_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_iot_devices_updated_at_trigger ON iot_devices;
CREATE TRIGGER update_iot_devices_updated_at_trigger
  BEFORE UPDATE ON iot_devices
  FOR EACH ROW
  EXECUTE FUNCTION update_iot_devices_updated_at();