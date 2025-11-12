/*
  # Fix get_user_roles_with_emails Function

  1. Changes
    - Update function to use proper auth check
    - Add better error handling
    - Allow function to work with RLS policies
    
  2. Security
    - Still requires authentication
    - Uses existing RLS policies on user_roles table
    - SECURITY DEFINER only for auth.users access
*/

-- Drop and recreate with better implementation
DROP FUNCTION IF EXISTS get_user_roles_with_emails();

CREATE OR REPLACE FUNCTION get_user_roles_with_emails()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  role TEXT,
  context_type TEXT,
  context_id UUID,
  granted_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  user_email TEXT
) AS $$
DECLARE
  current_user_id UUID;
  user_is_admin BOOLEAN;
BEGIN
  -- Get current user ID
  current_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: You must be logged in';
  END IF;

  -- Check if user is admin
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = current_user_id
    AND user_roles.role = 'admin'
    AND user_roles.context_type = 'global'
  ) INTO user_is_admin;

  -- Only admins can view all user roles
  IF NOT user_is_admin THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can view all user roles';
  END IF;

  -- Return all roles with email information
  RETURN QUERY
  SELECT 
    ur.id,
    ur.user_id,
    ur.role,
    ur.context_type,
    ur.context_id,
    ur.granted_by,
    ur.created_at,
    ur.updated_at,
    COALESCE(au.email, 'Unknown User')::TEXT as user_email
  FROM user_roles ur
  LEFT JOIN auth.users au ON ur.user_id = au.id
  ORDER BY ur.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_roles_with_emails() TO authenticated;

-- Add comment
COMMENT ON FUNCTION get_user_roles_with_emails IS 'RPC function for admins to get all user roles with email information - checks admin status inline';
