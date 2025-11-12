import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { TrendingUp, Activity, AlertCircle, Package, Download } from 'lucide-react';

export function Reports() {
  const [stats, setStats] = useState({ totalLivestock: 0, healthyLivestock: 0, sickLivestock: 0, totalFeeds: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const { data: livestock } = await supabase.from('livestock').select('status_kesehatan');
      const { data: feeds } = await supabase.from('feed_schedules').select('jumlah_pakan').eq('status', 'completed');
      const totalLivestock = livestock?.length || 0;
      const healthyLivestock = livestock?.filter((l: any) => l.status_kesehatan === 'sehat').length || 0;
      const sickLivestock = livestock?.filter((l: any) => l.status_kesehatan === 'sakit').length || 0;
      const totalFeeds = feeds?.reduce((acc: number, f: any) => acc + Number(f.jumlah_pakan), 0) || 0;
      setStats({ totalLivestock, healthyLivestock, sickLivestock, totalFeeds: Math.round(totalFeeds * 100) / 100 });
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (type: string) => {
    try {
      let data: any[] = [];
      let headers: string[] = [];
      switch (type) {
        case 'livestock':
          const { data: livestock } = await supabase.from('livestock').select('*');
          data = livestock || [];
          headers = ['id', 'nama', 'spesies', 'jenis_kelamin', 'berat_kg', 'status_kesehatan'];
          break;
        case 'feeds':
          const { data: feeds } = await supabase.from('feed_schedules').select('*');
          data = feeds || [];
          headers = ['id', 'tanggal', 'waktu_pemberian', 'jumlah_pakan', 'status'];
          break;
      }
      const csv = [headers.join(','), ...data.map((row) => headers.map((h) => row[h] || '').join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error:', error);
      alert('Gagal mengekspor data');
    }
  };

  const healthPercentage = stats.totalLivestock > 0 ? Math.round((stats.healthyLivestock / stats.totalLivestock) * 100) : 0;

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
          Laporan & Statistik
        </h1>
        <p style={{
          fontSize: '14px',
          color: '#6b7280',
          margin: 0
        }}>
          Analisis performa dan konsumsi peternakan
        </p>
      </div>

      {/* Loading State */}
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
      ) : (
        <>
          {/* Stats Cards Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '24px'
          }}>
            {/* Total Ternak */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
              padding: '20px',
              transition: 'box-shadow 0.3s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '8px',
                  backgroundColor: '#f3f4f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Activity size={24} style={{ color: '#6b7280' }} />
                </div>
                <div>
                  <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '4px' }}>Total Ternak</p>
                  <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#111827', margin: 0 }}>{stats.totalLivestock}</p>
                </div>
              </div>
            </div>

            {/* Ternak Sehat */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
              padding: '20px',
              transition: 'box-shadow 0.3s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '8px',
                  backgroundColor: '#d1fae5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <TrendingUp size={24} style={{ color: '#16a34a' }} />
                </div>
                <div>
                  <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '4px' }}>Ternak Sehat</p>
                  <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#16a34a', margin: 0 }}>{stats.healthyLivestock}</p>
                  <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>{healthPercentage}% dari total</p>
                </div>
              </div>
            </div>

            {/* Ternak Sakit */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
              padding: '20px',
              transition: 'box-shadow 0.3s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '8px',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <AlertCircle size={24} style={{ color: '#dc2626' }} />
                </div>
                <div>
                  <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '4px' }}>Ternak Sakit</p>
                  <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#dc2626', margin: 0 }}>{stats.sickLivestock}</p>
                  <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>{stats.totalLivestock - stats.healthyLivestock - stats.sickLivestock} lainnya</p>
                </div>
              </div>
            </div>

            {/* Total Pakan */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
              padding: '20px',
              transition: 'box-shadow 0.3s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.1)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '8px',
                  backgroundColor: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Package size={24} style={{ color: '#2563eb' }} />
                </div>
                <div>
                  <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '4px' }}>Total Pakan</p>
                  <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#2563eb', margin: 0 }}>{stats.totalFeeds}</p>
                  <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>kilogram</p>
                </div>
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
            padding: '24px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#111827', margin: 0, marginBottom: '4px' }}>
                  Export Data
                </h2>
                <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                  Unduh data dalam format CSV untuk analisis lebih lanjut
                </p>
              </div>
              <Download size={24} style={{ color: '#9ca3af' }} />
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '16px'
            }}>
              <button
                onClick={() => handleExport('livestock')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  backgroundColor: '#16a34a',
                  color: 'white',
                  fontWeight: 500,
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#15803d'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Activity size={20} />
                  <span>Export Data Ternak</span>
                </div>
                <Download size={20} />
              </button>
              <button
                onClick={() => handleExport('feeds')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  fontWeight: 500,
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1d4ed8'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Package size={20} />
                  <span>Export Jadwal Pakan</span>
                </div>
                <Download size={20} />
              </button>
            </div>
          </div>

          {/* Health Status Alert */}
          <div style={{
            background: 'linear-gradient(to right, #f0fdf4, #dcfce7)',
            border: '1px solid #bbf7d0',
            borderRadius: '12px',
            padding: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <TrendingUp size={24} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#111827', margin: 0, marginBottom: '4px' }}>
                  Kesehatan Ternak Baik
                </h3>
                <p style={{ fontSize: '14px', color: '#4b5563', margin: 0 }}>
                  {healthPercentage}% dari total ternak dalam kondisi sehat. Pertahankan manajemen peternakan yang baik!
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
