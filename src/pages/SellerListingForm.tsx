import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createListing, updateListing, getListing } from '../lib/api/marketplace';
import { getLivestockList } from '../lib/api/livestock';
import { SALE_TYPE_OPTIONS, SALE_TYPE_LABELS } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import type { ListingFormData, Livestock } from '../lib/types';

export default function SellerListingForm() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [livestock, setLivestock] = useState<Livestock[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<ListingFormData>({
    title: '',
    description: '',
    price_idr: 0,
    stock: 1,
    sale_type: [],
    livestock_id: undefined
  });

  useEffect(() => {
    if (user) {
      loadLivestock();
      if (isEdit && id) {
        loadListing();
      }
    }
  }, [id, user, isEdit]);

  const loadLivestock = async () => {
    if (!user) return;
    const result = await getLivestockList(user.id);
    if (result.data) {
      setLivestock(result.data);
    }
  };

  const loadListing = async () => {
    if (!id) return;
    const { data, error } = await getListing(id);
    if (error) {
      console.error('Error loading listing:', error);
      alert('Gagal memuat data listing');
      return;
    }
    if (data) {
      console.log('Loaded listing data:', data);
      setFormData({
        title: data.title,
        description: data.description || '',
        price_idr: data.price_idr,
        stock: data.stock,
        sale_type: data.sale_type,
        livestock_id: data.livestock_id
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.sale_type.length === 0) {
      alert('Pilih minimal satu tipe penjualan');
      return;
    }

    setLoading(true);

    if (isEdit && id) {
      const { error } = await updateListing(id, formData);
      if (error) {
        alert('Gagal mengupdate listing');
      } else {
        navigate('/seller/listings');
      }
    } else {
      const { error } = await createListing(formData);
      if (error) {
        alert('Gagal membuat listing');
      } else {
        navigate('/seller/listings');
      }
    }

    setLoading(false);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '14px',
    outline: 'none',
    backgroundColor: 'white'
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '14px',
    fontWeight: 500,
    color: '#111827',
    marginBottom: '8px'
  };

  return (
    <div>
      {/* Back Button */}
      <button
        onClick={() => navigate('/seller/listings')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: '#6b7280',
          fontSize: '14px',
          fontWeight: 500,
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          marginBottom: '24px',
          padding: 0
        }}
        onMouseOver={(e) => e.currentTarget.style.color = '#111827'}
        onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
      >
        <ArrowLeft size={18} />
        Kembali ke Listing
      </button>

      {/* Page Title */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#111827', margin: 0 }}>
          {isEdit ? 'Edit Listing' : 'Buat Listing Baru'}
        </h1>
      </div>

      {/* Form Container */}
      <div style={{ maxWidth: '600px' }}>
        <form onSubmit={handleSubmit}>
          {/* Ternak (Optional) */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
              Ternak (Optional)
            </label>
            <select
              value={formData.livestock_id || ''}
              onChange={(e) =>
                setFormData({ ...formData, livestock_id: e.target.value || undefined })
              }
              style={{
                ...inputStyle,
                cursor: 'pointer'
              }}
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            >
              <option value="">Pilih ternak (opsional)</option>
              {livestock.map((animal) => (
                <option key={animal.id} value={animal.id}>
                  {animal.kode_ternak || animal.nama} - {animal.spesies}
                </option>
              ))}
            </select>
            <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
              Link listing ke data ternak yang ada
            </p>
          </div>

          {/* Judul Listing */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
              Judul Listing <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              style={inputStyle}
              placeholder="contoh: Sapi Limosin Jantan"
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          {/* Deskripsi */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
              Deskripsi
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              style={{
                ...inputStyle,
                resize: 'vertical',
                fontFamily: 'inherit'
              }}
              placeholder="Deskripsikan kondisi ternak, riwayat kesehatan, dll"
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          {/* Tipe Penjualan */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
              Tipe Penjualan <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {SALE_TYPE_OPTIONS.map((type) => (
                <label
                  key={type}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    value={type}
                    checked={formData.sale_type.includes(type)}
                    onChange={(e) => {
                      const newSaleTypes = e.target.checked
                        ? [...formData.sale_type, type]
                        : formData.sale_type.filter(t => t !== type);
                      setFormData({ ...formData, sale_type: newSaleTypes });
                    }}
                    style={{ marginRight: '8px', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '14px', color: '#374151' }}>
                    {SALE_TYPE_LABELS[type]}
                  </span>
                </label>
              ))}
            </div>
            {formData.sale_type.length === 0 && (
              <p style={{ fontSize: '12px', color: '#ef4444', marginTop: '4px' }}>
                Pilih minimal satu tipe penjualan
              </p>
            )}
          </div>

          {/* Harga */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>
              Harga (IDR) <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="number"
              value={formData.price_idr}
              onChange={(e) =>
                setFormData({ ...formData, price_idr: parseFloat(e.target.value) || 0 })
              }
              required
              min="0"
              step="1000"
              style={inputStyle}
              placeholder="0"
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          {/* Stok */}
          <div style={{ marginBottom: '32px' }}>
            <label style={labelStyle}>
              Stok <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="number"
              value={formData.stock}
              onChange={(e) =>
                setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })
              }
              required
              min="0"
              style={inputStyle}
              placeholder="1"
              onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
              onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={() => navigate('/seller/listings')}
              style={{
                flex: 1,
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#374151',
                backgroundColor: '#f3f4f6',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#e5e7eb'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 1,
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 600,
                color: 'white',
                backgroundColor: loading ? '#9ca3af' : '#7c3aed',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = '#6d28d9';
              }}
              onMouseOut={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = '#7c3aed';
              }}
            >
              {loading ? 'Menyimpan...' : isEdit ? 'Update Listing' : 'Buat Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
