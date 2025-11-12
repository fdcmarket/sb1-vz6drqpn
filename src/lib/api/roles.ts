import { supabase } from '../supabase';
import type { UserRole, UserRoleFormData, SearchUser } from '../types';

export async function getUserRoles(userId?: string) {
  try {
    let query = supabase
      .from('user_roles')
      .select('*')
      .order('created_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data: data as UserRole[], error: null };
  } catch (error) {
    console.error('Error fetching user roles:', error);
    return { data: null, error };
  }
}

export async function getAllRolesWithUsers() {
  try {
    console.log('[getAllRolesWithUsers] Fetching user roles with emails via Edge Function...');

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      throw new Error('No active session');
    }

    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-user-roles-with-emails`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch roles');
    }

    const rolesData = await response.json();

    console.log('[getAllRolesWithUsers] Success, found:', rolesData?.length || 0, 'roles');

    const rolesWithUsers = (rolesData || []).map((role: any) => ({
      id: role.id,
      user_id: role.user_id,
      role: role.role,
      context_type: role.context_type,
      context_id: role.context_id,
      granted_by: role.granted_by,
      created_at: role.created_at,
      updated_at: role.updated_at,
      user: {
        id: role.user_id,
        email: role.user_email || 'Unknown User'
      }
    }));

    return { data: rolesWithUsers as UserRole[], error: null };
  } catch (error: any) {
    console.error('[getAllRolesWithUsers] Exception:', error);
    return {
      data: null,
      error: {
        message: error.message || 'Failed to fetch roles',
        details: error
      }
    };
  }
}

export async function getRolesForContext(contextType: string, contextId?: string) {
  try {
    let query = supabase
      .from('user_roles')
      .select('*')
      .eq('context_type', contextType);

    if (contextId) {
      query = query.eq('context_id', contextId);
    }

    const { data, error } = await query;

    if (error) throw error;
    return { data: data as UserRole[], error: null };
  } catch (error) {
    console.error('Error fetching roles for context:', error);
    return { data: null, error };
  }
}

export async function createUserRole(roleData: UserRoleFormData) {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('User not authenticated');
    }

    const { data, error } = await supabase
      .from('user_roles')
      .insert([{
        user_id: roleData.user_id,
        role: roleData.role,
        context_type: roleData.context_type,
        context_id: roleData.context_id,
        granted_by: user.id
      }])
      .select()
      .single();

    if (error) throw error;
    return { data: data as UserRole, error: null };
  } catch (error: any) {
    console.error('Error creating user role:', error);
    return {
      data: null,
      error: {
        message: error.message || 'Failed to create role',
        details: error
      }
    };
  }
}

export async function deleteUserRole(roleId: string) {
  try {
    const { error } = await supabase
      .from('user_roles')
      .delete()
      .eq('id', roleId);

    if (error) throw error;
    return { data: true, error: null };
  } catch (error) {
    console.error('Error deleting user role:', error);
    return { data: null, error };
  }
}

export async function isAdmin(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('is_admin');

    if (error) {
      console.error('Error checking admin status:', error);
      return false;
    }

    return data === true;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}

export async function searchUsers(searchTerm: string = '', limitCount: number = 20) {
  try {
    console.log('[searchUsers] Searching for:', searchTerm, 'limit:', limitCount);

    const { data, error } = await supabase.rpc('search_users', {
      search_term: searchTerm,
      limit_count: limitCount
    });

    if (error) {
      console.error('[searchUsers] RPC error:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      throw error;
    }

    console.log('[searchUsers] Success, found:', data?.length || 0, 'users');
    return { data: data as SearchUser[], error: null };
  } catch (error: any) {
    console.error('[searchUsers] Exception caught:', error);

    const errorMessage = error.message || 'Failed to search users';

    if (errorMessage.includes('Unauthorized') || errorMessage.includes('Only admins')) {
      return {
        data: null,
        error: {
          message: 'Anda tidak memiliki akses admin untuk mencari user',
          details: error
        }
      };
    }

    if (errorMessage.includes('function') && errorMessage.includes('does not exist')) {
      return {
        data: null,
        error: {
          message: 'Function search_users belum tersedia. Pastikan migrasi database sudah dijalankan.',
          details: error
        }
      };
    }

    return {
      data: null,
      error: {
        message: errorMessage,
        details: error
      }
    };
  }
}

export async function getCurrentUserRoles() {
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { data: [], error: null };
    }

    const { data, error } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', user.id);

    if (error) throw error;
    return { data: data as UserRole[], error: null };
  } catch (error) {
    console.error('Error fetching current user roles:', error);
    return { data: null, error };
  }
}

export function hasRole(roles: UserRole[], requiredRole: string): boolean {
  return roles.some(r => r.role === requiredRole);
}

export function hasAnyRole(roles: UserRole[], requiredRoles: string[]): boolean {
  return roles.some(r => requiredRoles.includes(r.role));
}

export function hasContextAccess(
  roles: UserRole[],
  contextType: string,
  contextId?: string
): boolean {
  return roles.some(r => {
    if (r.context_type === 'global' && (r.role === 'admin' || r.role === 'manager')) {
      return true;
    }

    if (r.context_type === contextType) {
      if (contextId) {
        return r.context_id === contextId;
      }
      return true;
    }

    return false;
  });
}
