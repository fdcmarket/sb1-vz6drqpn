/*
  # Fix search_users Function - Match Exact Column Types

  1. Changes
    - Update function to match exact column types from auth.users
    - email is varchar, not text
    - Handle nullable fields properly

  2. Notes
    - auth.users.email is character varying (varchar)
    - auth.users.created_at is timestamptz (nullable)
*/

-- Drop existing function
DROP FUNCTION IF EXISTS search_users(TEXT, INT);

-- Recreate with correct types matching auth.users schema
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
    COALESCE(au.email, '')::TEXT as email,
    COALESCE(au.created_at, NOW())::TIMESTAMPTZ as created_at
  FROM auth.users au
  WHERE 
    au.email IS NOT NULL
    AND (
      search_term = '' 
      OR search_term IS NULL 
      OR au.email ILIKE ('%' || search_term || '%')
    )
  ORDER BY au.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add helpful comment
COMMENT ON FUNCTION search_users IS 'RPC function for admins to search users - handles varchar to text conversion';
