import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Eye } from 'lucide-react';
import { getOrdersForUser, formatCurrency } from '../lib/api/marketplace';
import { ORDER_STATUS_LABELS } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import type { Order } from '../lib/types';

export default function SellerOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    if (user) {
      loadOrders();
    }
  }, [user, statusFilter]);

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await getOrdersForUser(user.id, {
      role: 'seller',
      status: statusFilter || undefined
    });
    if (data) {
      setOrders(data);
    }
    setLoading(false);
  };

  const getStatusStyle = (status: string): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      padding: '4px 12px',
      fontSize: '12px',
      fontWeight: 600,
      borderRadius: '12px',
      display: 'inline-block'
    };

    switch (status) {
      case 'pending':
        return { ...baseStyle, backgroundColor: '#fef3c7', color: '#92400e' };
      case 'paid':
        return { ...baseStyle, backgroundColor: '#d1fae5', color: '#065f46' };
      case 'processing':
        return { ...baseStyle, backgroundColor: '#dbeafe', color: '#1e40af' };
      case 'completed':
        return { ...baseStyle, backgroundColor: '#f3f4f6', color: '#374151' };
      case 'cancelled':
      case 'refunded':
        return { ...baseStyle, backgroundColor: '#fee2e2', color: '#991b1b' };
      default:
        return { ...baseStyle, backgroundColor: '#f3f4f6', color: '#374151' };
    }
  };

  const filterButtonStyle = (isActive: boolean): React.CSSProperties => ({
    padding: '10px 16px',
    fontSize: '14px',
    fontWeight: 500,
    borderRadius: '8px',
    border: isActive ? 'none' : '1px solid #d1d5db',
    backgroundColor: isActive ? '#7c3aed' : 'white',
    color: isActive ? 'white' : '#374151',
    cursor: 'pointer',
    transition: 'all 0.2s'
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7eb',
            borderTopColor: '#3b82f6',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Memuat pesanan...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#111827', margin: 0 }}>
            Pesanan Masuk
          </h1>
          <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>
            Kelola pesanan dari pembeli
          </p>
        </div>

        {/* Filter Buttons */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setStatusFilter('')}
            style={filterButtonStyle(statusFilter === '')}
            onMouseOver={(e) => {
              if (statusFilter !== '') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== '') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Semua
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            style={filterButtonStyle(statusFilter === 'pending')}
            onMouseOver={(e) => {
              if (statusFilter !== 'pending') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'pending') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Menunggu Pembayaran
          </button>
          <button
            onClick={() => setStatusFilter('paid')}
            style={filterButtonStyle(statusFilter === 'paid')}
            onMouseOver={(e) => {
              if (statusFilter !== 'paid') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'paid') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Dibayar
          </button>
          <button
            onClick={() => setStatusFilter('processing')}
            style={filterButtonStyle(statusFilter === 'processing')}
            onMouseOver={(e) => {
              if (statusFilter !== 'processing') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'processing') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Diproses
          </button>
        </div>
      </div>

      {/* Content */}
      {orders.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '64px 24px',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <Package
            size={64}
            style={{
              color: '#9ca3af',
              margin: '0 auto 16px',
              display: 'block'
            }}
          />
          <p style={{ color: '#6b7280', fontSize: '16px' }}>
            Belum ada pesanan masuk
          </p>
        </div>
      ) : (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e5e7eb',
          overflow: 'hidden'
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ backgroundColor: '#f9fafb' }}>
                <tr>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Order ID
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Produk
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Jumlah
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Total
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Status
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'left',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Tanggal
                  </th>
                  <th style={{
                    padding: '12px 24px',
                    textAlign: 'right',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order, index) => (
                  <tr
                    key={order.id}
                    style={{
                      borderTop: index > 0 ? '1px solid #f3f4f6' : 'none',
                      transition: 'background-color 0.15s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'white'}
                  >
                    <td style={{ padding: '16px 24px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        fontSize: '14px',
                        fontFamily: 'monospace',
                        color: '#111827'
                      }}>
                        #{order.id.slice(0, 8)}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {order.listing && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img
                            src={order.listing.images?.[0] || 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg'}
                            alt={order.listing.title}
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '8px',
                              objectFit: 'cover'
                            }}
                          />
                          <div style={{
                            fontSize: '14px',
                            fontWeight: 500,
                            color: '#111827'
                          }}>
                            {order.listing.title}
                          </div>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '14px', color: '#111827' }}>
                        {order.quantity}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: '#111827'
                      }}>
                        {formatCurrency(order.total_amount)}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', whiteSpace: 'nowrap' }}>
                      <span style={getStatusStyle(order.status)}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td style={{
                      padding: '16px 24px',
                      whiteSpace: 'nowrap',
                      fontSize: '14px',
                      color: '#6b7280'
                    }}>
                      {new Date(order.created_at).toLocaleDateString('id-ID')}
                    </td>
                    <td style={{
                      padding: '16px 24px',
                      whiteSpace: 'nowrap',
                      textAlign: 'right'
                    }}>
                      <Link
                        to={`/orders/${order.id}`}
                        style={{
                          display: 'inline-flex',
                          padding: '6px',
                          color: '#3b82f6',
                          borderRadius: '4px',
                          textDecoration: 'none'
                        }}
                        title="Lihat Detail"
                        onMouseOver={(e) => {
                          e.currentTarget.style.backgroundColor = '#eff6ff';
                          e.currentTarget.style.color = '#2563eb';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = '#3b82f6';
                        }}
                      >
                        <Eye size={18} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
