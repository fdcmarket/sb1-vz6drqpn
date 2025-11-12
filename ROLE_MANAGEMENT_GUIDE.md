# Role Management System - Ternakindo

## Overview
Sistem Role Management untuk Ternakindo menggunakan context-based access control yang memungkinkan granular permissions berdasarkan role dan context (global, farm, location).

## Database Schema

### Table: `user_roles`
```sql
- id (UUID, PK)
- user_id (UUID, FK to auth.users)
- role (app_role enum: admin, manager, staff, viewer)
- context_type (TEXT: global, farm, location, etc.)
- context_id (UUID, nullable)
- granted_by (UUID, FK to auth.users)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

### Enum: `app_role`
- **admin**: Full system access and user management
- **manager**: Farm/location management and oversight
- **staff**: Daily operations (feeding, health checks)
- **viewer**: Read-only access to data

## Security (RLS)

### RLS Policies
1. Users can view their own roles
2. Admins can view all roles
3. Only admins can insert/update/delete roles

### Helper Functions
- `is_admin(user_id UUID)`: Check if user has admin role
- `search_users(search_term TEXT, limit_count INT)`: Secure user search for admins only

## API Functions

### Core Functions (`src/lib/api/roles.ts`)

```typescript
// Get roles for a specific user
getUserRoles(userId?: string): Promise<{data: UserRole[], error: any}>

// Get all roles with user details
getAllRolesWithUsers(): Promise<{data: UserRole[], error: any}>

// Get roles for specific context
getRolesForContext(contextType: string, contextId?: string)

// Create new role assignment
createUserRole(roleData: UserRoleFormData)

// Delete role assignment
deleteUserRole(roleId: string)

// Check if current user is admin
isAdmin(): Promise<boolean>

// Search users (admin only)
searchUsers(searchTerm: string, limitCount: number)

// Get current user's roles
getCurrentUserRoles()

// Helper: Check if user has specific role
hasRole(roles: UserRole[], requiredRole: string): boolean

// Helper: Check if user has any of the required roles
hasAnyRole(roles: UserRole[], requiredRoles: string[]): boolean

// Helper: Check if user has access to specific context
hasContextAccess(roles: UserRole[], contextType: string, contextId?: string): boolean
```

## UI - Admin Roles Page

### Location: `/admin/roles`

### Features
1. **Role List Table**
   - Shows all role assignments
   - Displays: User email, Role badge, Context, Grant date
   - Delete action per role

2. **Assign Role Form** (Modal)
   - User search with autocomplete
   - Role selection (admin, manager, staff, viewer)
   - Context type selection (global, farm, location)
   - Optional context ID input

3. **Access Control**
   - Page only accessible by admins
   - Shows "Access Denied" message for non-admins
   - Automatic admin check on page load

## Testing Guide

### 1. Setup First Admin User

```sql
-- Run this SQL to create your first admin user
-- Replace 'YOUR_USER_ID' with your actual user UUID from auth.users

INSERT INTO user_roles (user_id, role, context_type, granted_by)
VALUES (
  'YOUR_USER_ID',  -- Get this from auth.users table or Supabase Auth dashboard
  'admin',
  'global',
  'YOUR_USER_ID'
);
```

### 2. Test Admin Access

1. Login dengan user yang sudah di-assign role admin
2. Navigasi ke menu "Role Management" di sidebar
3. Halaman harus load dengan tabel role assignments
4. Jika tidak admin, akan muncul pesan "Akses Ditolak"

### 3. Test Assign Role

1. Klik tombol "+ Assign Role"
2. Ketik email user di search box (min 2 karakter)
3. Pilih user dari dropdown autocomplete
4. Pilih role (admin/manager/staff/viewer)
5. Pilih context type:
   - **global**: System-wide access
   - **farm**: Per-farm access (perlu farm_id di context_id)
   - **location**: Per-location access
6. Klik "Assign Role"
7. Role baru muncul di tabel

### 4. Test Delete Role

1. Cari role assignment yang ingin dihapus
2. Klik tombol "Hapus" (trash icon)
3. Konfirmasi deletion
4. Role terhapus dari tabel

### 5. Test Context-Based Access (Livestock)

Sample RLS policies telah ditambahkan untuk demonstrasi:

```sql
-- Staff dengan farm context hanya bisa akses livestock di farm mereka
-- Test steps:

1. Assign user dengan role 'staff' dan context_type 'farm':
   INSERT INTO user_roles (user_id, role, context_type, context_id, granted_by)
   VALUES ('USER_UUID', 'staff', 'farm', 'FARM_UUID', 'ADMIN_UUID');

2. Set farm_id pada livestock:
   UPDATE livestock SET farm_id = 'FARM_UUID' WHERE id = 'LIVESTOCK_UUID';

3. Login dengan user staff tersebut
4. User hanya bisa lihat livestock dengan farm_id yang match
5. Admin & global manager tetap bisa lihat semua livestock
```

## Context-Based Access Examples

### Global Context
```typescript
// Admin dengan global access
{
  user_id: "user-uuid",
  role: "admin",
  context_type: "global",
  context_id: null
}

// Manager dengan global access - bisa manage semua farm
{
  user_id: "user-uuid",
  role: "manager",
  context_type: "global",
  context_id: null
}
```

### Farm Context
```typescript
// Staff hanya bisa akses farm tertentu
{
  user_id: "user-uuid",
  role: "staff",
  context_type: "farm",
  context_id: "farm-uuid-123"
}
```

### Location Context
```typescript
// Viewer hanya bisa lihat data di lokasi tertentu
{
  user_id: "user-uuid",
  role: "viewer",
  context_type: "location",
  context_id: "location-uuid-456"
}
```

## RLS Policy Examples

### Sample: Livestock Access Control

```sql
-- Policy untuk livestock: staff dengan farm context bisa akses
CREATE POLICY "Staff can view farm livestock"
  ON livestock FOR SELECT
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
  );
```

### How to Apply Similar Policies

1. Identify the table that needs context-based access
2. Add context columns (e.g., `farm_id`, `location_id`)
3. Create RLS policies that check:
   - Is user admin? → Full access
   - Does user have global manager role? → Full access
   - Does user have matching context? → Context-specific access

Example template:
```sql
CREATE POLICY "Context-based access"
  ON your_table FOR SELECT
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
      AND ur.context_type = 'YOUR_CONTEXT_TYPE'
      AND ur.context_id = your_table.YOUR_CONTEXT_ID_COLUMN
    )
  );
```

## Integration Examples

### Check User Roles in Component

```typescript
import { getCurrentUserRoles, hasRole, hasContextAccess } from '@/lib/api/roles';

// In component
const [userRoles, setUserRoles] = useState<UserRole[]>([]);

useEffect(() => {
  loadUserRoles();
}, []);

const loadUserRoles = async () => {
  const { data } = await getCurrentUserRoles();
  if (data) setUserRoles(data);
};

// Check if user is admin
const isAdmin = hasRole(userRoles, 'admin');

// Check if user has farm access
const hasFarmAccess = hasContextAccess(userRoles, 'farm', farmId);

// Conditional rendering
{isAdmin && <AdminOnlyButton />}
{hasFarmAccess && <FarmDataTable />}
```

### Protect Routes

```typescript
import { isAdmin } from '@/lib/api/roles';

function AdminRoute({ children }) {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const admin = await isAdmin();
    setAuthorized(admin);
    setLoading(false);
  };

  if (loading) return <Loading />;
  if (!authorized) return <AccessDenied />;

  return <>{children}</>;
}
```

## Troubleshooting

### Cannot access admin page
- Check if user has admin role with global context
- Run: `SELECT * FROM user_roles WHERE user_id = 'YOUR_UUID';`
- Grant admin: See "Setup First Admin User" section

### RPC function error "Unauthorized"
- Only admins can call `search_users()` RPC
- Verify admin role is assigned correctly

### Context-based access not working
- Ensure the table has the context column (e.g., `farm_id`)
- Check RLS policies are created and enabled
- Verify user has role with matching context_type and context_id

## Files Created/Modified

### Database
- ✅ `supabase/migrations/create_user_roles_and_permissions_v2.sql`

### Types
- ✅ `src/lib/types.ts` (added role types)

### API
- ✅ `src/lib/api/roles.ts` (new file)

### UI
- ✅ `src/pages/AdminRoles.tsx` (new file)
- ✅ `src/App.tsx` (added route)
- ✅ `src/components/Layout.tsx` (added menu item)

### Documentation
- ✅ `ROLE_MANAGEMENT_GUIDE.md` (this file)

## Next Steps

1. Create more granular roles as needed
2. Add context columns to other tables (feed_schedules, iot_devices, etc.)
3. Implement RLS policies for all protected tables
4. Add role-based UI hiding/showing in components
5. Create audit logs for role changes
6. Add role expiration/temporary roles if needed

## Support

For issues or questions:
1. Check RLS policies with `EXPLAIN` query
2. Verify user_roles table has correct data
3. Test with different user accounts
4. Check Supabase logs for RLS violations
