/*
  # Fix search_users Function Return Type

  1. Changes
    - Drop and recreate search_users function with explicit type casting
    - Ensure return structure matches exactly with table definition
    - Add better error handling

  2. Security
    - Maintains SECURITY DEFINER
    - Keeps admin-only access check
*/

-- Drop existing function
DROP FUNCTION IF EXISTS search_users(TEXT, INT);

-- Recreate with explicit casting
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
    au.id::UUID,
    au.email::TEXT,
    au.created_at::TIMESTAMPTZ
  FROM auth.users au
  WHERE 
    (search_term = '' OR search_term IS NULL) OR
    au.email ILIKE ('%' || search_term || '%')
  ORDER BY au.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment
COMMENT ON FUNCTION search_users IS 'RPC function for admins to search users securely with explicit type casting';
