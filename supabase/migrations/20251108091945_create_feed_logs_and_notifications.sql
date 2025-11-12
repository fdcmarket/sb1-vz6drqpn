/*
  # Create Feed Logs and Notifications Tables

  1. New Tables
    - `feed_logs`
      - `id` (uuid, primary key)
      - `schedule_id` (uuid, foreign key to feed_schedules)
      - `livestock_id` (uuid, foreign key to livestock)
      - `status` (text) - completed, skipped
      - `actual_quantity` (numeric) - actual amount fed
      - `notes` (text) - execution notes
      - `device_id` (text) - optional IoT device that executed
      - `payload` (jsonb) - optional device payload
      - `executed_at` (timestamptz) - when the feed was executed
      - `created_at` (timestamptz)
    
    - `notifications`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - optional user reference
      - `type` (text) - feed_completed, feed_skipped, livestock_health, device_offline, etc.
      - `title` (text)
      - `message` (text)
      - `reference_id` (uuid) - ID of related entity
      - `reference_type` (text) - feed_schedule, livestock, device, etc.
      - `is_read` (boolean)
      - `created_at` (timestamptz)

  2. Updates to feed_schedules
    - Add `device_id` column for IoT device assignment
    - Add `livestock_code` column for quick reference
    - Ensure status constraint

  3. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Create feed_logs table
CREATE TABLE IF NOT EXISTS feed_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID REFERENCES feed_schedules(id) ON DELETE CASCADE,
  livestock_id UUID REFERENCES livestock(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'skipped')),
  actual_quantity NUMERIC,
  notes TEXT,
  device_id TEXT,
  payload JSONB,
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  reference_id UUID,
  reference_type TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add columns to feed_schedules if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'feed_schedules' AND column_name = 'device_id') THEN
    ALTER TABLE feed_schedules ADD COLUMN device_id TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'feed_schedules' AND column_name = 'livestock_code') THEN
    ALTER TABLE feed_schedules ADD COLUMN livestock_code TEXT;
  END IF;
END $$;

-- Add status constraint if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'feed_schedules_status_check'
  ) THEN
    ALTER TABLE feed_schedules ADD CONSTRAINT feed_schedules_status_check 
      CHECK (status IN ('scheduled', 'completed', 'skipped', 'pending'));
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_feed_logs_schedule_id ON feed_logs(schedule_id);
CREATE INDEX IF NOT EXISTS idx_feed_logs_livestock_id ON feed_logs(livestock_id);
CREATE INDEX IF NOT EXISTS idx_feed_logs_executed_at ON feed_logs(executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feed_schedules_status ON feed_schedules(status);
CREATE INDEX IF NOT EXISTS idx_feed_schedules_livestock_id ON feed_schedules(livestock_id);

-- Enable Row Level Security
ALTER TABLE feed_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Authenticated users can view feed logs" ON feed_logs;
DROP POLICY IF EXISTS "Authenticated users can create feed logs" ON feed_logs;
DROP POLICY IF EXISTS "Authenticated users can view notifications" ON notifications;
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON notifications;
DROP POLICY IF EXISTS "Authenticated users can update notifications" ON notifications;

-- Policies for feed_logs
CREATE POLICY "Authenticated users can view feed logs"
  ON feed_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create feed logs"
  ON feed_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policies for notifications
CREATE POLICY "Authenticated users can view notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);