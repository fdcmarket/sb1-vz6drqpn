/*
  # Create User Roles and Permissions System

  1. New Types
    - `app_role` enum
      - 'admin' - Full system access
      - 'manager' - Farm/location management
      - 'staff' - Daily operations (feeding, health checks)
      - 'viewer' - Read-only access

  2. New Tables
    - `user_roles`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `role` (app_role enum)
      - `context_type` (text) - 'global', 'farm', 'location', etc.
      - `context_id` (uuid) - ID of the context entity (farm_id, location_id, etc.)
      - `granted_by` (uuid) - User who granted this role
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  3. Functions
    - `update_updated_at()` - Trigger function for updated_at
    - `is_admin()` - Check if current user is admin
    - `search_users()` - RPC function for secure user search

  4. Security
    - Enable RLS on `user_roles` table
    - Policies:
      - Users can view their own roles
      - Admins can view all roles
      - Only admins can insert/update/delete roles
    - Sample RLS policy for livestock: staff with 'farm' context can access livestock with matching farm_id

  5. Indexes
    - Index on user_id for fast role lookups
    - Index on role for filtering
    - Index on context_type and context_id for permission checks
*/

-- Create app_role enum
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('admin', 'manager', 'staff', 'viewer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create user_roles table
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'viewer',
  context_type TEXT NOT NULL DEFAULT 'global',
  context_id UUID,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role, context_type, context_id)
);

-- Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for user_roles
DROP TRIGGER IF EXISTS set_user_roles_updated_at ON user_roles;
CREATE TRIGGER set_user_roles_updated_at
  BEFORE UPDATE ON user_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Create helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(check_user_id UUID DEFAULT NULL)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM user_roles
    WHERE user_id = COALESCE(check_user_id, auth.uid())
    AND role = 'admin'
    AND context_type = 'global'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create RPC function for secure user search
CREATE OR REPLACE FUNCTION search_users(search_term TEXT DEFAULT '', limit_count INT DEFAULT 20)
RETURNS TABLE (
  id UUID,
  email TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  -- Only admins can search users
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can search users';
  END IF;

  RETURN QUERY
  SELECT 
    au.id,
    au.email,
    au.created_at
  FROM auth.users au
  WHERE 
    search_term = '' OR
    au.email ILIKE '%' || search_term || '%'
  ORDER BY au.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);
CREATE INDEX IF NOT EXISTS idx_user_roles_context ON user_roles(context_type, context_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_granted_by ON user_roles(granted_by);

-- Enable Row Level Security
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON user_roles;

-- RLS Policies for user_roles
-- Users can view their own roles
CREATE POLICY "Users can view own roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can view all roles
CREATE POLICY "Admins can view all roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (is_admin());

-- Admins can insert roles
CREATE POLICY "Admins can insert roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- Admins can update roles
CREATE POLICY "Admins can update roles"
  ON user_roles FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

-- Admins can delete roles
CREATE POLICY "Admins can delete roles"
  ON user_roles FOR DELETE
  TO authenticated
  USING (is_admin());

-- Add farm_id column to livestock table if not exists (for context-based access)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'livestock' AND column_name = 'farm_id'
  ) THEN
    ALTER TABLE livestock ADD COLUMN farm_id UUID;
    CREATE INDEX IF NOT EXISTS idx_livestock_farm_id ON livestock(farm_id);
  END IF;
END $$;

-- Sample RLS Policy: Staff with 'farm' context can access livestock with matching farm_id
-- This demonstrates context-based access control
DROP POLICY IF EXISTS "Staff can view farm livestock" ON livestock;
CREATE POLICY "Staff can view farm livestock"
  ON livestock FOR SELECT
  TO authenticated
  USING (
    -- Admin can see all
    is_admin() OR
    -- Manager with global context can see all
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role = 'manager'
      AND context_type = 'global'
    ) OR
    -- Staff with farm context can see livestock in their farm
    EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('staff', 'manager')
      AND ur.context_type = 'farm'
      AND ur.context_id = livestock.farm_id
    )
  );

-- Sample: Staff with farm context can update livestock in their farm
DROP POLICY IF EXISTS "Staff can update farm livestock" ON livestock;
CREATE POLICY "Staff can update farm livestock"
  ON livestock FOR UPDATE
  TO authenticated
  USING (
    is_admin() OR
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role = 'manager'
      AND context_type = 'global'
    ) OR
    EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('staff', 'manager')
      AND ur.context_type = 'farm'
      AND ur.context_id = livestock.farm_id
    )
  )
  WITH CHECK (
    is_admin() OR
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
      AND role = 'manager'
      AND context_type = 'global'
    ) OR
    EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role IN ('staff', 'manager')
      AND ur.context_type = 'farm'
      AND ur.context_id = livestock.farm_id
    )
  );

-- Comment for documentation
COMMENT ON TABLE user_roles IS 'User role assignments with context-based permissions. Context can be global, farm, location, etc.';
COMMENT ON COLUMN user_roles.context_type IS 'Type of context: global (system-wide), farm, location, etc.';
COMMENT ON COLUMN user_roles.context_id IS 'UUID of the context entity (e.g., farm_id, location_id)';
COMMENT ON FUNCTION is_admin IS 'Helper function to check if a user has admin role';
COMMENT ON FUNCTION search_users IS 'RPC function for admins to search users securely';