import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Bell, CheckCircle } from 'lucide-react';

export function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadNotifications();
  }, [user]);

  const loadNotifications = async () => {
    try {
      const { data, error } = await supabase.from('notifications').select('*').eq('user_id', user?.id).order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: '28px',
          fontWeight: 'bold',
          color: '#111827',
          margin: 0,
          marginBottom: '8px'
        }}>
          Notifikasi
        </h1>
        <p style={{
          fontSize: '14px',
          color: '#6b7280',
          margin: 0
        }}>
          {unreadCount > 0 ? (
            <>
              <span style={{ fontWeight: 600, color: '#16a34a' }}>{unreadCount}</span> notifikasi belum dibaca
            </>
          ) : (
            'Semua notifikasi sudah dibaca'
          )}
        </p>
      </div>

      {/* Notifications List */}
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
      ) : notifications.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {notifications.map((notification) => (
            <div
              key={notification.id}
              style={{
                backgroundColor: notification.is_read ? 'white' : '#f0fdf4',
                border: '1px solid',
                borderColor: notification.is_read ? '#e5e7eb' : '#bbf7d0',
                borderLeft: notification.is_read ? '1px solid #e5e7eb' : '4px solid #16a34a',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                {/* Icon */}
                <div style={{
                  flexShrink: 0,
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: notification.is_read ? '#f3f4f6' : '#d1fae5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {notification.is_read ? (
                    <CheckCircle size={20} style={{ color: '#9ca3af' }} />
                  ) : (
                    <Bell size={20} style={{ color: '#16a34a' }} />
                  )}
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '8px' }}>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: 600,
                      color: '#111827',
                      margin: 0
                    }}>
                      {notification.judul || 'Notifikasi'}
                    </h3>
                    {!notification.is_read && (
                      <span style={{
                        flexShrink: 0,
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#d1fae5',
                        color: '#065f46'
                      }}>
                        Baru
                      </span>
                    )}
                  </div>
                  <p style={{
                    fontSize: '14px',
                    color: '#4b5563',
                    margin: 0,
                    marginBottom: '12px',
                    lineHeight: '1.5'
                  }}>
                    {notification.message || notification.pesan}
                  </p>
                  <p style={{
                    fontSize: '12px',
                    color: '#9ca3af',
                    margin: 0
                  }}>
                    {new Date(notification.created_at).toLocaleString('id-ID', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '48px',
          textAlign: 'center'
        }}>
          <Bell style={{ width: '48px', height: '48px', margin: '0 auto 16px', color: '#d1d5db' }} />
          <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>Belum ada notifikasi</p>
        </div>
      )}
    </div>
  );
}
