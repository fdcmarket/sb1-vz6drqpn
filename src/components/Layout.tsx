import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Beef,
  Radio,
  Calendar,
  Bell,
  FileText,
  Menu,
  X,
  LogOut,
  Shield,
  ShoppingBag,
  Package,
  DollarSign
} from 'lucide-react';

export function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Ternak', href: '/livestock', icon: Beef },
    { name: 'IoT Devices', href: '/iot', icon: Radio },
    { name: 'Jadwal Pakan', href: '/feeds', icon: Calendar },
    { name: 'Notifikasi', href: '/notifications', icon: Bell },
    { name: 'Laporan', href: '/reports', icon: FileText },
    { name: 'Marketplace', href: '/marketplace', icon: ShoppingBag },
    { name: 'Listing Saya', href: '/seller/listings', icon: Package },
    { name: 'Pesanan Masuk', href: '/seller/orders', icon: DollarSign },
    { name: 'Role Management', href: '/admin/roles', icon: Shield },
  ];

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    return location.pathname.startsWith(href);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      {/* Top Navbar */}
      <nav style={{
        backgroundColor: '#111827',
        height: '64px',
        position: 'fixed',
        width: '100%',
        top: 0,
        zIndex: 50,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '100%',
          padding: '0 24px'
        }}>
          {/* Left: Menu + Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                color: 'white'
              }}
              className="lg:hidden"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <h1 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              color: 'white',
              margin: 0
            }}>
              Ternakindo
            </h1>
          </div>

          {/* Right: User Email + Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{
              color: '#9ca3af',
              fontSize: '14px',
              display: 'none'
            }} className="sm:inline">
              {user?.email}
            </span>
            <button
              onClick={handleSignOut}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                fontSize: '14px',
                fontWeight: 500,
                borderRadius: '6px',
                color: 'white',
                backgroundColor: '#ef4444',
                border: 'none',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Sidebar Desktop */}
      <aside style={{
        display: 'none',
        position: 'fixed',
        top: '64px',
        left: 0,
        width: '220px',
        height: 'calc(100vh - 64px)',
        backgroundColor: '#1f2937',
        overflowY: 'auto'
      }} className="lg:block">
        <nav style={{ padding: '16px 8px' }}>
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  marginBottom: '4px',
                  fontSize: '14px',
                  fontWeight: 500,
                  borderRadius: '8px',
                  textDecoration: 'none',
                  color: active ? '#ffffff' : '#d1d5db',
                  backgroundColor: active ? '#374151' : 'transparent',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  if (!active) e.currentTarget.style.backgroundColor = '#2d3748';
                }}
                onMouseLeave={(e) => {
                  if (!active) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 40,
          display: 'flex'
        }} className="lg:hidden">
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)'
            }}
            onClick={() => setSidebarOpen(false)}
          />
          <div style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            width: '280px',
            height: '100%',
            backgroundColor: '#1f2937',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ padding: '16px', borderBottom: '1px solid #374151' }}>
              <h2 style={{ color: 'white', fontSize: '18px', fontWeight: 'bold', margin: 0 }}>Menu</h2>
            </div>
            <nav style={{ padding: '16px 8px', flex: 1, overflowY: 'auto' }}>
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 16px',
                      marginBottom: '4px',
                      fontSize: '14px',
                      fontWeight: 500,
                      borderRadius: '8px',
                      textDecoration: 'none',
                      color: active ? '#ffffff' : '#d1d5db',
                      backgroundColor: active ? '#374151' : 'transparent',
                      transition: 'all 0.2s'
                    }}
                  >
                    <Icon size={18} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main style={{
        marginTop: '64px',
        marginLeft: 0,
        minHeight: 'calc(100vh - 64px)'
      }} className="lg:ml-[220px]">
        <div style={{
          padding: '24px',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
