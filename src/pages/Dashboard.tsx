import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  Leaf,
  Heart,
  Wallet,
  ShoppingBag,
  BarChart3,
  Thermometer,
  Store,
  Bell
} from 'lucide-react';

interface DashboardStats {
  totalLivestock: number;
  healthyLivestock: number;
  totalRevenue: number;
  totalTransactions: number;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalLivestock: 0,
    healthyLivestock: 0,
    totalRevenue: 0,
    totalTransactions: 0
  });
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('Peternak');

  useEffect(() => {
    if (user) {
      loadDashboardData();
      loadUserName();
    }
  }, [user]);

  const loadUserName = async () => {
    if (!user) return;
    const email = user.email || '';
    const name = email.split('@')[0];
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    setUserName(formattedName);
  };

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      const [livestockRes, ordersRes] = await Promise.all([
        supabase
          .from('livestock')
          .select('id, status_kesehatan')
          .eq('peternak_id', user.id),
        supabase
          .from('orders')
          .select('total_amount, status, listing:listings!inner(seller_id)')
          .eq('listing.seller_id', user.id)
      ]);

      const totalLivestock = livestockRes.data?.length || 0;
      const healthyLivestock = livestockRes.data?.filter(
        (l) => l.status_kesehatan === 'Sehat'
      ).length || 0;

      const completedOrders = ordersRes.data?.filter(
        (o) => o.status === 'completed'
      ) || [];

      const totalRevenue = completedOrders.reduce(
        (sum, order) => sum + (order.total_amount || 0),
        0
      );

      const totalTransactions = ordersRes.data?.length || 0;

      setStats({
        totalLivestock,
        healthyLivestock,
        totalRevenue,
        totalTransactions
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7eb',
            borderTopColor: '#16a34a',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Memuat data...</p>
        </div>
      </div>
    );
  }

  const summaryCards = [
    {
      icon: Leaf,
      label: 'Ternak',
      value: stats.totalLivestock.toString(),
      bgColor: '#dcfce7',
      iconColor: '#16a34a'
    },
    {
      icon: Heart,
      label: 'Sehat',
      value: 'Sehat',
      subtitle: `${stats.healthyLivestock} dari ${stats.totalLivestock}`,
      bgColor: '#dbeafe',
      iconColor: '#2563eb'
    },
    {
      icon: Wallet,
      label: 'Pendapatan',
      value: `Rp.${(stats.totalRevenue / 1000000).toFixed(1).replace('.', ',')}jt`,
      bgColor: '#e0e7ff',
      iconColor: '#6366f1'
    },
    {
      icon: ShoppingBag,
      label: 'Transaksi',
      value: stats.totalTransactions.toString(),
      bgColor: '#fef3c7',
      iconColor: '#f59e0b'
    }
  ];

  const features = [
    {
      icon: Leaf,
      label: 'Manajemen Ternak',
      path: '/livestock',
      bgColor: '#dcfce7',
      iconColor: '#16a34a'
    },
    {
      icon: Thermometer,
      label: 'Pementauan',
      path: '/iot-devices',
      bgColor: '#dbeafe',
      iconColor: '#2563eb'
    },
    {
      icon: BarChart3,
      label: 'Analitik',
      path: '/reports',
      bgColor: '#e0e7ff',
      iconColor: '#6366f1'
    },
    {
      icon: Store,
      label: 'Marketplace',
      path: '/marketplace',
      bgColor: '#fef3c7',
      iconColor: '#f59e0b'
    }
  ];

  return (
    <div style={{ maxWidth: '100%', margin: '0 auto' }}>
      {/* Header with Logo and Notification */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#dcfce7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Leaf size={24} style={{ color: '#16a34a' }} />
          </div>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            color: '#111827',
            margin: 0
          }}>
            Ternakindo
          </h1>
        </div>
        <Link
          to="/notifications"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            backgroundColor: 'white',
            textDecoration: 'none',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#f9fafb';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'white';
          }}
        >
          <Bell size={20} style={{ color: '#111827' }} />
        </Link>
      </div>

      {/* Hero Section */}
      <div style={{
        backgroundColor: '#e0f2fe',
        borderRadius: '20px',
        padding: '32px 24px',
        marginBottom: '32px',
        position: 'relative',
        overflow: 'hidden',
        minHeight: '180px'
      }}>
        <div style={{
          position: 'relative',
          zIndex: 1
        }}>
          <h2 style={{
            fontSize: '32px',
            fontWeight: 'bold',
            color: '#0c4a6e',
            margin: 0,
            marginBottom: '8px'
          }}>
            Halo, {userName}!
          </h2>
          <p style={{
            fontSize: '16px',
            color: '#075985',
            margin: 0
          }}>
            Selamat datang di dashboard Ternakindo
          </p>
        </div>

        {/* Decorative illustration placeholder */}
        <div style={{
          position: 'absolute',
          right: '20px',
          bottom: '0',
          width: '140px',
          height: '140px',
          opacity: 0.3
        }}>
          <div style={{
            position: 'absolute',
            bottom: '10px',
            left: '20px',
            width: '80px',
            height: '60px',
            backgroundColor: '#7dd3fc',
            borderRadius: '40px 40px 0 0',
            opacity: 0.5
          }} />
          <div style={{
            position: 'absolute',
            bottom: '20px',
            right: '10px',
            width: '40px',
            height: '40px',
            backgroundColor: '#86efac',
            borderRadius: '50%',
            opacity: 0.5
          }} />
        </div>
      </div>

      {/* Ringkasan Section */}
      <div style={{ marginBottom: '32px' }}>
        <h3 style={{
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#111827',
          margin: 0,
          marginBottom: '16px'
        }}>
          Ringkasan
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '12px'
        }}>
          {summaryCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <div
                key={index}
                style={{
                  backgroundColor: card.bgColor,
                  borderRadius: '16px',
                  padding: '20px',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '12px'
                }}>
                  <Icon size={20} style={{ color: card.iconColor }} />
                  <span style={{
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#374151'
                  }}>
                    {card.label}
                  </span>
                </div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: 'bold',
                  color: '#111827',
                  lineHeight: 1.2
                }}>
                  {card.value}
                </div>
                {card.subtitle && (
                  <div style={{
                    fontSize: '13px',
                    color: '#6b7280',
                    marginTop: '4px'
                  }}>
                    {card.subtitle}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fitur Section */}
      <div>
        <h3 style={{
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#111827',
          margin: 0,
          marginBottom: '16px'
        }}>
          Fitur
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px'
        }}>
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Link
                key={index}
                to={feature.path}
                style={{
                  textDecoration: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '16px',
                    backgroundColor: feature.bgColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <Icon size={28} style={{ color: feature.iconColor }} />
                </div>
                <span style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#374151',
                  textAlign: 'center',
                  lineHeight: 1.3
                }}>
                  {feature.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
