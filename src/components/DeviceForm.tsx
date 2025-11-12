import { useState } from 'react';
import type { IoTDevice, IoTDeviceFormData } from '../lib/types';
import { DEVICE_TYPE_OPTIONS } from '../lib/types';

interface DeviceFormProps {
  mode: 'create' | 'edit';
  initialValues?: IoTDevice;
  onSubmit: (data: IoTDeviceFormData) => Promise<void>;
  onCancel: () => void;
}

interface FormErrors {
  device_id?: string;
  name?: string;
}

export function DeviceForm({ mode, initialValues, onSubmit, onCancel }: DeviceFormProps) {
  const [formData, setFormData] = useState<IoTDeviceFormData>({
    device_id: initialValues?.device_id || '',
    name: initialValues?.name || '',
    device_type: initialValues?.device_type || '',
    location: initialValues?.location || '',
    metadata: initialValues?.metadata || {}
  });

  const [metadataText, setMetadataText] = useState(
    initialValues?.metadata ? JSON.stringify(initialValues.metadata, null, 2) : ''
  );

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.device_id.trim()) {
      newErrors.device_id = 'Device ID wajib diisi';
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Nama device wajib diisi';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      let metadata = {};
      if (metadataText.trim()) {
        try {
          metadata = JSON.parse(metadataText);
        } catch {
          metadata = { raw: metadataText };
        }
      }

      await onSubmit({ ...formData, metadata });
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorTextStyle = {
    fontSize: '12px',
    color: '#ef4444',
    marginTop: '4px'
  };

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
        {/* Device ID */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Device ID <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.device_id}
            onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
            placeholder="Contoh: TEMP001"
            disabled={mode === 'edit'}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.device_id ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s',
              backgroundColor: mode === 'edit' ? '#f3f4f6' : 'white',
              cursor: mode === 'edit' ? 'not-allowed' : 'text'
            }}
            onFocus={(e) => mode === 'create' && (e.target.style.borderColor = '#16a34a')}
            onBlur={(e) => e.target.style.borderColor = errors.device_id ? '#ef4444' : '#e5e7eb'}
          />
          {errors.device_id && <p style={errorTextStyle}>{errors.device_id}</p>}
        </div>

        {/* Name */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>
            Nama Device <span style={{ color: '#e11d48' }}>*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Contoh: Sensor Suhu Kandang A"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.name ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.name ? '#ef4444' : '#e5e7eb'}
          />
          {errors.name && <p style={errorTextStyle}>{errors.name}</p>}
        </div>

        {/* Device Type */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>Tipe Device</label>
          <select
            value={formData.device_type}
            onChange={(e) => setFormData({ ...formData, device_type: e.target.value })}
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
            <option value="">Pilih Tipe</option>
            {DEVICE_TYPE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option.replace(/_/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>Lokasi</label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="Contoh: Kandang A1"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Metadata */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          <label style={{ fontWeight: 600 }}>
            Metadata (JSON)
            <span style={{ fontWeight: 400, color: '#6b7280', marginLeft: '8px' }}>Opsional</span>
          </label>
          <textarea
            value={metadataText}
            onChange={(e) => setMetadataText(e.target.value)}
            rows={4}
            placeholder='{"firmware": "v1.2.3", "model": "DHT22"}'
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              resize: 'vertical',
              fontSize: '13px',
              outline: 'none',
              transition: 'border-color 0.2s',
              fontFamily: 'monospace'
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
            <span>{isSubmitting ? 'Menyimpan...' : mode === 'create' ? 'Tambah Device' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
