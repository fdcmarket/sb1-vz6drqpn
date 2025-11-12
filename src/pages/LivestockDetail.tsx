import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Weight, MapPin, Activity, User } from 'lucide-react';
import { getLivestockById } from '../lib/api/livestock';
import { calculateAge, formatDateOnly } from '../lib/utils';
import type { Livestock } from '../lib/types';

export function LivestockDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [livestock, setLivestock] = useState<Livestock | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) loadLivestock();
  }, [id]);

  const loadLivestock = async () => {
    if (!id) return;

    setLoading(true);
    const response = await getLivestockById(id);

    if (response.data) {
      setLivestock(response.data);
    } else if (response.error) {
      setError(response.error);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTopColor: '#16a34a',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 12px'
          }}
        />
        <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>Memuat data...</p>
      </div>
    );
  }

  if (error || !livestock) {
    return (
      <div>
        <button
          onClick={() => navigate('/livestock')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            fontSize: '14px',
            fontWeight: 500,
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            backgroundColor: 'white',
            color: '#374151',
            cursor: 'pointer',
            marginBottom: '24px'
          }}
        >
          <ArrowLeft size={16} />
          <span>Kembali</span>
        </button>

        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
            padding: '48px',
            textAlign: 'center'
          }}
        >
          <p style={{ fontSize: '14px', color: '#ef4444', margin: 0 }}>
            {error || 'Data tidak ditemukan'}
          </p>
        </div>
      </div>
    );
  }

  const age = calculateAge(livestock.tanggal_lahir);

  return (
    <div>
      {/* Back Button */}
      <button
        onClick={() => navigate('/livestock')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          fontSize: '14px',
          fontWeight: 500,
          borderRadius: '8px',
          border: '1px solid #d1d5db',
          backgroundColor: 'white',
          color: '#374151',
          cursor: 'pointer',
          marginBottom: '24px',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f9fafb';
          e.currentTarget.style.borderColor = '#9ca3af';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'white';
          e.currentTarget.style.borderColor = '#d1d5db';
        }}
      >
        <ArrowLeft size={16} />
        <span>Kembali</span>
      </button>

      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#111827',
            margin: 0,
            marginBottom: '8px'
          }}
        >
          Detail Ternak
        </h1>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
          Informasi lengkap data ternak
        </p>
      </div>

      {/* Detail Card */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '32px'
        }}
      >
        {/* Header with Status Badge */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: 0, marginBottom: '4px' }}>
              {livestock.nama}
            </h2>
            {livestock.kode_ternak && (
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
                Kode: {livestock.kode_ternak}
              </p>
            )}
          </div>
          <span
            style={{
              padding: '8px 16px',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 600,
              textTransform: 'capitalize',
              ...(livestock.status_kesehatan === 'sehat'
                ? {
                    backgroundColor: '#d1fae5',
                    color: '#065f46'
                  }
                : livestock.status_kesehatan === 'sakit'
                ? {
                    backgroundColor: '#fee2e2',
                    color: '#991b1b'
                  }
                : {
                    backgroundColor: '#fed7aa',
                    color: '#9a3412'
                  })
            }}
          >
            {livestock.status_kesehatan}
          </span>
        </div>

        {/* Info Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '24px'
          }}
        >
          {/* Spesies */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: '#f3f4f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Activity size={20} style={{ color: '#6b7280' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>Spesies</p>
                <p style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0, textTransform: 'capitalize' }}>
                  {livestock.spesies}
                </p>
              </div>
            </div>
          </div>

          {/* Jenis Kelamin */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: '#f3f4f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <User size={20} style={{ color: '#6b7280' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>Jenis Kelamin</p>
                <p style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0, textTransform: 'capitalize' }}>
                  {livestock.jenis_kelamin}
                </p>
              </div>
            </div>
          </div>

          {/* Tanggal Lahir & Umur */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Calendar size={20} style={{ color: '#2563eb' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>Tanggal Lahir & Umur</p>
                <p style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0 }}>
                  {formatDateOnly(livestock.tanggal_lahir)}
                </p>
                <p style={{ fontSize: '14px', color: '#2563eb', margin: 0 }}>
                  {age}
                </p>
              </div>
            </div>
          </div>

          {/* Berat Badan */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: '#d1fae5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Weight size={20} style={{ color: '#16a34a' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>Berat Badan</p>
                <p style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0 }}>
                  {livestock.berat_badan} kg
                </p>
              </div>
            </div>
          </div>

          {/* Lokasi Kandang */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '8px',
                  backgroundColor: '#fef3c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <MapPin size={20} style={{ color: '#d97706' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>Lokasi Kandang</p>
                <p style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0 }}>
                  {livestock.lokasi_kandang}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <div
          style={{
            marginTop: '32px',
            paddingTop: '24px',
            borderTop: '1px solid #e5e7eb',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}
        >
          <div>
            <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0, marginBottom: '4px' }}>
              Ditambahkan
            </p>
            <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
              {formatDateOnly(livestock.created_at)}
            </p>
          </div>
          <div>
            <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0, marginBottom: '4px' }}>
              Terakhir Diupdate
            </p>
            <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
              {formatDateOnly(livestock.updated_at || livestock.created_at)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
