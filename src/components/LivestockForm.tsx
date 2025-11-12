import { useState } from 'react';
import type { Livestock, LivestockFormData } from '../lib/types';
import { SPESIES_OPTIONS, JENIS_KELAMIN_OPTIONS, STATUS_KESEHATAN_OPTIONS } from '../lib/types';

interface LivestockFormProps {
  mode: 'create' | 'edit';
  initialValues?: Livestock;
  onSubmit: (data: LivestockFormData) => Promise<void>;
  onCancel: () => void;
}

interface FormErrors {
  nama?: string;
  spesies?: string;
  jenis_kelamin?: string;
  tanggal_lahir?: string;
  berat_badan?: string;
  status_kesehatan?: string;
  lokasi_kandang?: string;
}

export function LivestockForm({ mode, initialValues, onSubmit, onCancel }: LivestockFormProps) {
  const [formData, setFormData] = useState<LivestockFormData>({
    nama: initialValues?.nama || '',
    kode_ternak: initialValues?.kode_ternak || '',
    spesies: initialValues?.spesies || '',
    jenis_kelamin: initialValues?.jenis_kelamin || '',
    tanggal_lahir: initialValues?.tanggal_lahir || '',
    berat_badan: initialValues?.berat_badan || 0,
    status_kesehatan: initialValues?.status_kesehatan || '',
    lokasi_kandang: initialValues?.lokasi_kandang || ''
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.nama.trim()) {
      newErrors.nama = 'Nama wajib diisi';
    }

    if (!formData.spesies) {
      newErrors.spesies = 'Spesies wajib dipilih';
    }

    if (!formData.jenis_kelamin) {
      newErrors.jenis_kelamin = 'Jenis kelamin wajib dipilih';
    }

    if (!formData.tanggal_lahir) {
      newErrors.tanggal_lahir = 'Tanggal lahir wajib diisi';
    }

    if (!formData.berat_badan || formData.berat_badan <= 0) {
      newErrors.berat_badan = 'Berat badan harus lebih dari 0 kg';
    }

    if (!formData.status_kesehatan) {
      newErrors.status_kesehatan = 'Status kesehatan wajib dipilih';
    }

    if (!formData.lokasi_kandang.trim()) {
      newErrors.lokasi_kandang = 'Lokasi kandang wajib diisi';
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
      await onSubmit(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    outline: 'none',
    transition: 'border-color 0.2s',
    backgroundColor: 'white'
  };

  const errorInputStyle = {
    ...inputStyle,
    borderColor: '#ef4444'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    fontWeight: 500,
    color: '#374151',
    marginBottom: '6px'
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
          gridTemplateColumns: '1fr 220px',
          gap: '16px',
          alignItems: 'start'
        }}
      >
        {/* Row 1: Nama (flex) | Kode Ternak (fixed) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>Nama <span style={{ color: '#e11d48' }}>*</span></label>
          <input
            type="text"
            value={formData.nama}
            onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
            placeholder="Contoh: Sapi 001"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: errors.nama ? '1px solid #ef4444' : '1px solid #e5e7eb',
              borderRadius: '8px',
              boxSizing: 'border-box',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = '#16a34a'}
            onBlur={(e) => e.target.style.borderColor = errors.nama ? '#ef4444' : '#e5e7eb'}
          />
          {errors.nama && <p style={errorTextStyle}>{errors.nama}</p>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 600 }}>Kode Ternak</label>
          <input
            type="text"
            value={formData.kode_ternak || ''}
            onChange={(e) => setFormData({ ...formData, kode_ternak: e.target.value })}
            placeholder="001"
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

        {/* Row 2: Spesies (left) | Jenis Kelamin (right) */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Spesies <span style={{ color: '#e11d48' }}>*</span></label>
            <select
              value={formData.spesies}
              onChange={(e) => setFormData({ ...formData, spesies: e.target.value })}
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: errors.spesies ? '1px solid #ef4444' : '1px solid #e5e7eb',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.spesies ? '#ef4444' : '#e5e7eb'}
            >
              <option value="">Pilih Spesies</option>
              {SPESIES_OPTIONS.map((o) => <option key={o} value={o.toLowerCase()}>{o}</option>)}
            </select>
            {errors.spesies && <p style={errorTextStyle}>{errors.spesies}</p>}
          </div>

          <div style={{ flex: '0 0 220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Jenis Kelamin <span style={{ color: '#e11d48' }}>*</span></label>
            <select
              value={formData.jenis_kelamin}
              onChange={(e) => setFormData({ ...formData, jenis_kelamin: e.target.value })}
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: errors.jenis_kelamin ? '1px solid #ef4444' : '1px solid #e5e7eb',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.jenis_kelamin ? '#ef4444' : '#e5e7eb'}
            >
              <option value="">Pilih Jenis Kelamin</option>
              <option value="jantan">Jantan</option>
              <option value="betina">Betina</option>
            </select>
            {errors.jenis_kelamin && <p style={errorTextStyle}>{errors.jenis_kelamin}</p>}
          </div>
        </div>

        {/* Row 3: Tanggal Lahir (flex) | Berat (fixed small) */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Tanggal Lahir <span style={{ color: '#e11d48' }}>*</span></label>
            <input
              type="date"
              value={formData.tanggal_lahir}
              onChange={(e) => setFormData({ ...formData, tanggal_lahir: e.target.value })}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: errors.tanggal_lahir ? '1px solid #ef4444' : '1px solid #e5e7eb',
                borderRadius: '8px',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.tanggal_lahir ? '#ef4444' : '#e5e7eb'}
            />
            {errors.tanggal_lahir && <p style={errorTextStyle}>{errors.tanggal_lahir}</p>}
          </div>

          <div style={{ flex: '0 0 140px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Berat Badan (kg) <span style={{ color: '#e11d48' }}>*</span></label>
            <input
              type="number"
              value={formData.berat_badan}
              onChange={(e) => setFormData({ ...formData, berat_badan: parseFloat(e.target.value) || 0 })}
              min={0}
              step="0.1"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: errors.berat_badan ? '1px solid #ef4444' : '1px solid #e5e7eb',
                borderRadius: '8px',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.berat_badan ? '#ef4444' : '#e5e7eb'}
            />
            {errors.berat_badan && <p style={errorTextStyle}>{errors.berat_badan}</p>}
          </div>
        </div>

        {/* Row 4: Status Kesehatan (left) | Lokasi Kandang (right) */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Status Kesehatan <span style={{ color: '#e11d48' }}>*</span></label>
            <select
              value={formData.status_kesehatan}
              onChange={(e) => setFormData({ ...formData, status_kesehatan: e.target.value })}
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: errors.status_kesehatan ? '1px solid #ef4444' : '1px solid #e5e7eb',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.status_kesehatan ? '#ef4444' : '#e5e7eb'}
            >
              <option value="">Pilih Status</option>
              {STATUS_KESEHATAN_OPTIONS.map((o) => <option key={o} value={o.toLowerCase()}>{o}</option>)}
            </select>
            {errors.status_kesehatan && <p style={errorTextStyle}>{errors.status_kesehatan}</p>}
          </div>

          <div style={{ flex: '0 0 220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 600 }}>Lokasi Kandang <span style={{ color: '#e11d48' }}>*</span></label>
            <input
              type="text"
              value={formData.lokasi_kandang}
              onChange={(e) => setFormData({ ...formData, lokasi_kandang: e.target.value })}
              placeholder="Contoh: Kandang A1"
              style={{
                width: '100%',
                padding: '10px 12px',
                border: errors.lokasi_kandang ? '1px solid #ef4444' : '1px solid #e5e7eb',
                borderRadius: '8px',
                boxSizing: 'border-box',
                fontSize: '14px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#16a34a'}
              onBlur={(e) => e.target.style.borderColor = errors.lokasi_kandang ? '#ef4444' : '#e5e7eb'}
            />
            {errors.lokasi_kandang && <p style={errorTextStyle}>{errors.lokasi_kandang}</p>}
          </div>
        </div>

        {/* Row 5: Catatan (full width) */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          <label style={{ fontWeight: 600 }}>Catatan</label>
          <textarea
            value={formData.catatan || ''}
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
              transition: 'border-color 0.2s',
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
            <span>{isSubmitting ? 'Menyimpan...' : mode === 'create' ? 'Tambah Ternak' : 'Simpan Perubahan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
