import { useState, useEffect } from 'react';
import type { FeedSchedule, FeedScheduleFormData, Livestock, IoTDevice } from '../lib/types';
import { getLivestockList } from '../lib/api/livestock';
import { getDeviceList } from '../lib/api/iot';

interface FeedFormProps {
  mode: 'create' | 'edit';
  initialValues?: FeedSchedule;
  onSubmit: (data: FeedScheduleFormData) => Promise<void>;
  onCancel: () => void;
}

interface FormErrors {
  livestock_id?: string;
  tanggal?: string;
  waktu_pemberian?: string;
  jumlah_pakan?: string;
}

export function FeedForm({ mode, initialValues, onSubmit, onCancel }: FeedFormProps) {
  const [formData, setFormData] = useState<FeedScheduleFormData>({
    livestock_id: initialValues?.livestock_id || '',
    livestock_code: initialValues?.livestock_code || '',
    tanggal: initialValues?.tanggal || new Date().toISOString().split('T')[0],
    waktu_pemberian: initialValues?.waktu_pemberian || '07:00',
    jumlah_pakan: initialValues?.jumlah_pakan || 0,
    jenis_pakan: initialValues?.jenis_pakan || '',
    catatan: initialValues?.catatan || '',
    device_id: initialValues?.device_id || ''
  });

  const [livestock, setLivestock] = useState<Livestock[]>([]);
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoadingData(true);
    try {
      const [livestockRes, devicesRes] = await Promise.all([
        getLivestockList(),
        getDeviceList()
      ]);

      if (livestockRes.data) setLivestock(livestockRes.data);
      if (devicesRes.data) {
        const feederDevices = devicesRes.data.filter(d =>
          d.device_type === 'feeder' || d.device_type === 'gateway'
        );
        setDevices(feederDevices);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.livestock_id) {
      newErrors.livestock_id = 'Pilih ternak';
    }

    if (!formData.tanggal) {
      newErrors.tanggal = 'Tanggal wajib diisi';
    }

    if (!formData.waktu_pemberian) {
      newErrors.waktu_pemberian = 'Waktu wajib diisi';
    }

    if (!formData.jumlah_pakan || formData.jumlah_pakan <= 0) {
      newErrors.jumlah_pakan = 'Jumlah pakan harus lebih dari 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLivestockChange = (livestockId: string) => {
    const selected = livestock.find(l => l.id === livestockId);
    setFormData({
      ...formData,
      livestock_id: livestockId,
      livestock_code: selected?.kode_ternak || ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorTextStyle = {
    fontSize: '12px',
    color: '#ef4444',
    marginTop: '4px'
  };

  if (loadingData) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <div style={{
          width: '32px',
          height: '32px',
          border: '3px solid #e5e7eb',
          borderTopColor: '#16a34a',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
          margin: '0 auto 12px'
        }} />
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Memuat data...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px',
          alignItems: 'start'
        }}
      >
        {/* Livestock Selection */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Pilih Ternak <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <select
            value={formData.livestock_id}
            onChange={(e) => handleLivestockChange(e.target.value)}
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: errors.livestock_id ? '1px solid #ef4444' : '1px solid #e5e7eb',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none',
              backgroundColor: 'white',
              cursor: 'pointer'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.livestock_id ? '#ef4444' : '#e5e7eb'}
          >
            <option value="">-- Pilih Ternak --</option>
            {livestock.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nama} ({item.kode_ternak || item.id.substring(0, 8)}) - {item.spesies} - {item.lokasi_kandang}
              </option>
            ))}
          </select>
          {errors.livestock_id && <p style={errorTextStyle}>{errors.livestock_id}</p>}
        </div>

        {/* Date */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Tanggal <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <input
            type="date"
            value={formData.tanggal}
            onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.tanggal ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.tanggal ? '#ef4444' : '#e5e7eb'}
          />
          {errors.tanggal && <p style={errorTextStyle}>{errors.tanggal}</p>}
        </div>

        {/* Time */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Waktu <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <input
            type="time"
            value={formData.waktu_pemberian}
            onChange={(e) => setFormData({ ...formData, waktu_pemberian: e.target.value })}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.waktu_pemberian ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.waktu_pemberian ? '#ef4444' : '#e5e7eb'}
          />
          {errors.waktu_pemberian && <p style={errorTextStyle}>{errors.waktu_pemberian}</p>}
        </div>

        {/* Quantity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Jumlah Pakan (kg) <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <input
            type="number"
            value={formData.jumlah_pakan}
            onChange={(e) => setFormData({ ...formData, jumlah_pakan: parseFloat(e.target.value) || 0 })}
            min={0}
            step={0.1}
            placeholder="5.0"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.jumlah_pakan ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.jumlah_pakan ? '#ef4444' : '#e5e7eb'}
          />
          {errors.jumlah_pakan && <p style={errorTextStyle}>{errors.jumlah_pakan}</p>}
        </div>

        {/* Feed Type */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>Jenis Pakan</label>
          <input
            type="text"
            value={formData.jenis_pakan}
            onChange={(e) => setFormData({ ...formData, jenis_pakan: e.target.value })}
            placeholder="Contoh: Konsentrat, Rumput"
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
        </div>

        {/* Device Assignment */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Device Feeder (Opsional)
          </label>
          <select
            value={formData.device_id}
            onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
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
            <option value="">-- Tidak Ada --</option>
            {devices.map((device) => (
              <option key={device.id} value={device.device_id}>
                {device.name} ({device.device_id}) - {device.status === 'online' ? '🟢 Online' : '🔴 Offline'}
              </option>
            ))}
          </select>
        </div>

        {/* Notes */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          <label style={{ fontWeight: 600 }}>Catatan</label>
          <textarea
            value={formData.catatan}
            onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
            rows={3}
            placeholder="Catatan tambahan..."
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              resize: 'vertical',
              fontSize: '14px',
              outline: 'none',
              fontFamily: 'inherit'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Action Buttons */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
          <button
            type="button"
            onClick={onCancel}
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
            disabled={isSubmitting}
            style={{
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: 600,
              borderRadius: '8px',
              border: 'none',
              backgroundColor: isSubmitting ? '#9ca3af' : '#16a34a',
              color: 'white',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            onMouseEnter={(e) => {
              if (!isSubmitting) e.currentTarget.style.backgroundColor = '#15803d';
            }}
            onMouseLeave={(e) => {
              if (!isSubmitting) e.currentTarget.style.backgroundColor = '#16a34a';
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
            <span>{isSubmitting ? 'Menyimpan...' : mode === 'create' ? 'Tambah Jadwal' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
