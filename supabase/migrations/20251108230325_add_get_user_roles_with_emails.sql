/*
  # Add RPC Function to Get User Roles with Email

  1. New Functions
    - `get_user_roles_with_emails()` - Returns all user roles with email information
    - Joins user_roles with auth.users to get email data
    - Only accessible by admins

  2. Security
    - SECURITY DEFINER to access auth.users
    - Admin-only access check
*/

-- Create RPC function to get user roles with email information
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
BEGIN
  -- Only admins can view all user roles
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can view all user roles';
  END IF;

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

-- Add comment
COMMENT ON FUNCTION get_user_roles_with_emails IS 'RPC function for admins to get all user roles with email information';
