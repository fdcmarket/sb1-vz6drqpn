/*
  # Create get_user_roles_with_emails RPC Function

  1. New Functions
    - `get_user_roles_with_emails()` - Returns all user roles joined with user emails from auth.users
    - This function efficiently retrieves user roles with their corresponding email addresses
    
  2. Returns
    - All columns from user_roles table
    - user_email from auth.users table
    
  3. Security
    - Function runs with SECURITY DEFINER to access auth.users
    - Can only be called by authenticated users (enforced by edge function)
*/

-- Create function to get user roles with emails
CREATE OR REPLACE FUNCTION public.get_user_roles_with_emails()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  role text,
  context_type text,
  context_id uuid,
  granted_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  user_email text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT 
    ur.id,
    ur.user_id,
    ur.role,
    ur.context_type,
    ur.context_id,
    ur.granted_by,
    ur.created_at,
    ur.updated_at,
    COALESCE(au.email, 'Unknown User') as user_email
  FROM user_roles ur
  LEFT JOIN auth.users au ON ur.user_id = au.id
  ORDER BY ur.created_at DESC;
$$;
