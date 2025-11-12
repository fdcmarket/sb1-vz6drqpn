import { useEffect, useState } from 'react';
import { Shield, Plus, Trash2, Search, AlertCircle } from 'lucide-react';
import { Modal } from '../components/Modal';
import type { UserRole, UserRoleFormData, SearchUser, AppRole } from '../lib/types';
import { APP_ROLE_OPTIONS, ROLE_LABELS, ROLE_DESCRIPTIONS } from '../lib/types';
import {
  getAllRolesWithUsers,
  createUserRole,
  deleteUserRole,
  searchUsers,
  isAdmin
} from '../lib/api/roles';

export function AdminRoles() {
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  const [formData, setFormData] = useState<UserRoleFormData>({
    user_id: '',
    role: 'viewer',
    context_type: 'global',
    context_id: undefined
  });
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  useEffect(() => {
    if (isAdminUser) {
      loadRoles();
    }
  }, [isAdminUser]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const checkAdminStatus = async () => {
    setCheckingAdmin(true);
    try {
      const adminStatus = await isAdmin();
      setIsAdminUser(adminStatus);
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdminUser(false);
    } finally {
      setCheckingAdmin(false);
    }
  };

  const loadRoles = async () => {
    setLoading(true);
    try {
      const { data, error } = await getAllRolesWithUsers();
      if (error) throw error;
      setRoles(data || []);
    } catch (error) {
      console.error('Error loading roles:', error);
      showToast('Gagal memuat data roles', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchUsers = async (term: string) => {
    setUserSearch(term);

    if (term.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const { data, error } = await searchUsers(term, 10);
      if (error) {
        console.error('Error searching users:', error);
        showToast(error.message || 'Gagal mencari user', 'error');
        setSearchResults([]);
        return;
      }
      setSearchResults(data || []);
    } catch (error: any) {
      console.error('Error searching users:', error);
      showToast(error.message || 'Gagal mencari user', 'error');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectUser = (user: SearchUser) => {
    setFormData({ ...formData, user_id: user.id });
    setUserSearch(user.email);
    setSearchResults([]);
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const handleOpenModal = () => {
    setFormData({
      user_id: '',
      role: 'viewer',
      context_type: 'global',
      context_id: undefined
    });
    setUserSearch('');
    setSearchResults([]);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      user_id: '',
      role: 'viewer',
      context_type: 'global',
      context_id: undefined
    });
    setUserSearch('');
    setSearchResults([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.user_id) {
      showToast('Pilih user terlebih dahulu', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await createUserRole(formData);
      if (error) throw error;

      showToast('Role berhasil ditambahkan', 'success');
      handleCloseModal();
      await loadRoles();
    } catch (error: any) {
      console.error('Error creating role:', error);
      showToast(error.message || 'Gagal menambahkan role', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (role: UserRole) => {
    if (!confirm(`Hapus role ${ROLE_LABELS[role.role]} dari ${role.user?.email || 'user'}?`)) {
      return;
    }

    try {
      const { error } = await deleteUserRole(role.id);
      if (error) throw error;

      showToast('Role berhasil dihapus', 'success');
      await loadRoles();
    } catch (error) {
      console.error('Error deleting role:', error);
      showToast('Gagal menghapus role', 'error');
    }
  };

  const getRoleBadge = (role: AppRole) => {
    const colors = {
      admin: { bg: '#fef3c7', color: '#92400e' },
      manager: { bg: '#dbeafe', color: '#1e40af' },
      staff: { bg: '#d1fae5', color: '#065f46' },
      viewer: { bg: '#e5e7eb', color: '#374151' }
    };

    const color = colors[role];

    return (
      <span style={{
        display: 'inline-block',
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: color.bg,
        color: color.color
      }}>
        {ROLE_LABELS[role]}
      </span>
    );
  };

  if (checkingAdmin) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#16a34a',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 12px'
        }} />
        <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>Memeriksa akses...</p>
      </div>
    );
  }

  if (!isAdminUser) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '400px',
        padding: '48px 24px'
      }}>
        <AlertCircle size={64} style={{ color: '#ef4444', marginBottom: '16px' }} />
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: 0, marginBottom: '8px' }}>
          Akses Ditolak
        </h2>
        <p style={{ fontSize: '14px', color: '#6b7280', textAlign: 'center', maxWidth: '400px', margin: 0 }}>
          Anda tidak memiliki akses ke halaman ini. Hanya Administrator yang dapat mengelola roles pengguna.
        </p>
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 1000,
            padding: '12px 20px',
            borderRadius: '8px',
            backgroundColor: toast.type === 'success' ? '#10b981' : '#ef4444',
            color: 'white',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          {toast.message}
        </div>
      )}

      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: '28px',
          fontWeight: 'bold',
          color: '#111827',
          margin: 0,
          marginBottom: '8px'
        }}>
          Role Management
        </h1>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
          Kelola roles dan permissions pengguna sistem
        </p>
      </div>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        padding: '24px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#111827', margin: 0 }}>
            User Roles
          </h2>
          <button
            onClick={handleOpenModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: 600,
              borderRadius: '8px',
              color: 'white',
              backgroundColor: '#16a34a',
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#15803d'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
          >
            <Plus size={18} />
            <span>Assign Role</span>
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '4px solid #e5e7eb',
              borderTopColor: '#16a34a',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 12px'
            }} />
            <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>Memuat data...</p>
          </div>
        ) : roles.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              minWidth: '800px',
              borderCollapse: 'collapse',
              fontSize: '14px'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#111827' }}>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white'
                  }}>User</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white'
                  }}>Role</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white'
                  }}>Context</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white'
                  }}>Granted</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    color: 'white'
                  }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr
                    key={role.id}
                    style={{
                      backgroundColor: 'white',
                      borderBottom: '1px solid #e5e7eb',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                  >
                    <td style={{ padding: '12px 16px', color: '#111827', fontWeight: 500 }}>
                      {role.user?.email || 'Unknown User'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {getRoleBadge(role.role)}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#6b7280' }}>
                      {role.context_type}
                      {role.context_id && <span style={{ fontSize: '12px', color: '#9ca3af' }}> ({role.context_id.substring(0, 8)}...)</span>}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: '13px' }}>
                      {new Date(role.created_at).toLocaleDateString('id-ID')}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button
                        onClick={() => handleDelete(role)}
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          border: '1px solid #fca5a5',
                          borderRadius: '6px',
                          backgroundColor: 'white',
                          color: '#dc2626',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                        title="Hapus Role"
                      >
                        <Trash2 size={12} />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '48px 0',
            color: '#9ca3af'
          }}>
            <Shield style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.3 }} />
            <p style={{ fontSize: '16px', fontWeight: 500, color: '#6b7280', marginBottom: '8px' }}>
              Belum ada role yang di-assign
            </p>
            <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>
              Klik tombol "Assign Role" untuk menambahkan role pengguna
            </p>
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title="Assign Role ke User"
        >
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600 }}>
                  Cari User <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Search size={18} style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#9ca3af'
                  }} />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => handleSearchUsers(e.target.value)}
                    placeholder="Ketik email user (min. 2 karakter)..."
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 40px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxSizing: 'border-box',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#16a34a'}
                    onBlur={(e) => {
                      setTimeout(() => {
                        e.target.style.borderColor = '#e5e7eb';
                        setSearchResults([]);
                      }, 200);
                    }}
                  />
                  {searching && (
                    <div style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '16px',
                      height: '16px',
                      border: '2px solid #e5e7eb',
                      borderTopColor: '#16a34a',
                      borderRadius: '50%',
                      animation: 'spin 0.6s linear infinite'
                    }} />
                  )}
                  {searchResults.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: '4px',
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      zIndex: 10
                    }}>
                      {searchResults.map((user) => (
                        <div
                          key={user.id}
                          onClick={() => handleSelectUser(user)}
                          style={{
                            padding: '10px 12px',
                            cursor: 'pointer',
                            borderBottom: '1px solid #f3f4f6',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                        >
                          <div style={{ fontWeight: 500, color: '#111827' }}>{user.email}</div>
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>
                            Joined: {new Date(user.created_at).toLocaleDateString('id-ID')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {!searching && userSearch.length >= 2 && searchResults.length === 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: '4px',
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                      padding: '12px',
                      textAlign: 'center',
                      color: '#6b7280',
                      fontSize: '14px',
                      zIndex: 10
                    }}>
                      Tidak ada user ditemukan
                    </div>
                  )}
                </div>
                <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
                  Ketik minimal 2 karakter untuk mencari user berdasarkan email
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600 }}>
                  Role <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as AppRole })}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxSizing: 'border-box',
                    fontSize: '14px',
                    outline: 'none',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#16a34a'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                >
                  {APP_ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]} - {ROLE_DESCRIPTIONS[role]}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontWeight: 600 }}>Context Type</label>
                <select
                  value={formData.context_type}
                  onChange={(e) => setFormData({ ...formData, context_type: e.target.value })}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxSizing: 'border-box',
                    fontSize: '14px',
                    outline: 'none',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#16a34a'}
                  onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                >
                  <option value="global">Global (System-wide)</option>
                  <option value="farm">Farm (Per-farm access)</option>
                  <option value="location">Location (Per-location access)</option>
                </select>
              </div>

              {formData.context_type !== 'global' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontWeight: 600 }}>Context ID (UUID)</label>
                  <input
                    type="text"
                    value={formData.context_id || ''}
                    onChange={(e) => setFormData({ ...formData, context_id: e.target.value || undefined })}
                    placeholder="Masukkan UUID dari farm/location"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxSizing: 'border-box',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#16a34a'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                  <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>
                    Kosongkan untuk akses ke semua {formData.context_type}
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                  style={{
                    padding: '10px 20px',
                    fontSize: '14px',
                    fontWeight: 500,
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    backgroundColor: 'white',
                    color: '#374151',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    opacity: isSubmitting ? 0.5 : 1,
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSubmitting) {
                      e.currentTarget.style.backgroundColor = '#f9fafb';
                      e.currentTarget.style.borderColor = '#9ca3af';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'white';
                    e.currentTarget.style.borderColor = '#d1d5db';
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formData.user_id}
                  style={{
                    padding: '10px 20px',
                    fontSize: '14px',
                    fontWeight: 600,
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: (isSubmitting || !formData.user_id) ? '#9ca3af' : '#16a34a',
                    color: 'white',
                    cursor: (isSubmitting || !formData.user_id) ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSubmitting && formData.user_id) e.currentTarget.style.backgroundColor = '#15803d';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSubmitting && formData.user_id) e.currentTarget.style.backgroundColor = '#16a34a';
                  }}
                >
                  {isSubmitting && (
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid white',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      animation: 'spin 0.6s linear infinite'
                    }} />
                  )}
                  <span>{isSubmitting ? 'Menyimpan...' : 'Assign Role'}</span>
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
