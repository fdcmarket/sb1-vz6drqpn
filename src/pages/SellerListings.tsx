import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import {
  getListings,
  publishListing,
  unpublishListing,
  deleteListing,
  formatCurrency
} from '../lib/api/marketplace';
import { SALE_TYPE_LABELS } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import type { Listing } from '../lib/types';

export default function SellerListings() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    if (user) {
      loadListings();
    }
  }, [user, statusFilter]);

  const loadListings = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await getListings({
      seller_id: user.id,
      status: statusFilter || undefined,
      limit: 100
    });
    if (data) {
      setListings(data);
    }
    setLoading(false);
  };

  const handlePublish = async (id: string) => {
    const { error } = await publishListing(id);
    if (error) {
      alert('Gagal mempublish listing');
    } else {
      loadListings();
    }
  };

  const handleUnpublish = async (id: string) => {
    const { error } = await unpublishListing(id);
    if (error) {
      alert('Gagal mengubah status listing');
    } else {
      loadListings();
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;
    const { error } = await deleteListing(deleteModal);
    if (error) {
      alert('Gagal menghapus listing');
    } else {
      setDeleteModal(null);
      loadListings();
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
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Memuat listings...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#111827', margin: 0 }}>
              Listing Saya
            </h1>
            <p style={{ color: '#6b7280', fontSize: '14px', marginTop: '4px' }}>
              Kelola produk yang Anda jual
            </p>
          </div>
          <Link
            to="/seller/listings/create"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              backgroundColor: '#7c3aed',
              color: 'white',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 600,
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#6d28d9'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#7c3aed'}
          >
            <Plus size={18} />
            Buat Listing Baru
          </Link>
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
            onClick={() => setStatusFilter('draft')}
            style={filterButtonStyle(statusFilter === 'draft')}
            onMouseOver={(e) => {
              if (statusFilter !== 'draft') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'draft') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Draft
          </button>
          <button
            onClick={() => setStatusFilter('published')}
            style={filterButtonStyle(statusFilter === 'published')}
            onMouseOver={(e) => {
              if (statusFilter !== 'published') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'published') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Published
          </button>
          <button
            onClick={() => setStatusFilter('archived')}
            style={filterButtonStyle(statusFilter === 'archived')}
            onMouseOver={(e) => {
              if (statusFilter !== 'archived') e.currentTarget.style.backgroundColor = '#f9fafb';
            }}
            onMouseOut={(e) => {
              if (statusFilter !== 'archived') e.currentTarget.style.backgroundColor = 'white';
            }}
          >
            Archived
          </button>
        </div>
      </div>

      {/* Content */}
      {listings.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '64px 24px',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e5e7eb'
        }}>
          <p style={{ color: '#6b7280', fontSize: '16px', marginBottom: '16px' }}>
            Belum ada listing
          </p>
          <Link
            to="/seller/listings/create"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#7c3aed',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 500
            }}
          >
            <Plus size={18} />
            Buat listing pertama Anda
          </Link>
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
                    Tipe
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
                    Harga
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
                    Stok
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
                {listings.map((listing, index) => (
                  <tr
                    key={listing.id}
                    style={{
                      borderTop: index > 0 ? '1px solid #f3f4f6' : 'none',
                      transition: 'background-color 0.15s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'white'}
                  >
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={listing.images?.[0] || 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg'}
                          alt={listing.title}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '8px',
                            objectFit: 'cover'
                          }}
                        />
                        <div>
                          <div style={{
                            fontSize: '14px',
                            fontWeight: 500,
                            color: '#111827'
                          }}>
                            {listing.title}
                          </div>
                          {listing.livestock && (
                            <div style={{
                              fontSize: '13px',
                              color: '#6b7280',
                              marginTop: '2px'
                            }}>
                              {listing.livestock.kode_ternak || listing.livestock.nama}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {listing.sale_type.map((type, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: '13px',
                              color: '#374151',
                              padding: '2px 8px',
                              backgroundColor: '#f3f4f6',
                              borderRadius: '4px',
                              display: 'inline-block',
                              width: 'fit-content'
                            }}
                          >
                            {SALE_TYPE_LABELS[type]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: '#111827'
                      }}>
                        {formatCurrency(listing.price_idr)}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: listing.stock === 0 ? '#ef4444' : '#111827'
                      }}>
                        {listing.stock}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 12px',
                        fontSize: '12px',
                        fontWeight: 600,
                        borderRadius: '12px',
                        backgroundColor:
                          listing.status === 'published'
                            ? '#d1fae5'
                            : listing.status === 'draft'
                            ? '#fef3c7'
                            : '#f3f4f6',
                        color:
                          listing.status === 'published'
                            ? '#065f46'
                            : listing.status === 'draft'
                            ? '#92400e'
                            : '#374151'
                      }}>
                        {listing.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '12px'
                      }}>
                        {listing.status === 'draft' ? (
                          <button
                            onClick={() => handlePublish(listing.id)}
                            style={{
                              display: 'flex',
                              padding: '6px',
                              border: 'none',
                              background: 'none',
                              color: '#10b981',
                              cursor: 'pointer',
                              borderRadius: '4px'
                            }}
                            title="Publish"
                            onMouseOver={(e) => {
                              e.currentTarget.style.backgroundColor = '#f0fdf4';
                              e.currentTarget.style.color = '#059669';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = '#10b981';
                            }}
                          >
                            <Eye size={18} />
                          </button>
                        ) : listing.status === 'published' ? (
                          <button
                            onClick={() => handleUnpublish(listing.id)}
                            style={{
                              display: 'flex',
                              padding: '6px',
                              border: 'none',
                              background: 'none',
                              color: '#6b7280',
                              cursor: 'pointer',
                              borderRadius: '4px'
                            }}
                            title="Unpublish"
                            onMouseOver={(e) => {
                              e.currentTarget.style.backgroundColor = '#f3f4f6';
                              e.currentTarget.style.color = '#374151';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = '#6b7280';
                            }}
                          >
                            <EyeOff size={18} />
                          </button>
                        ) : null}
                        <Link
                          to={`/seller/listings/edit/${listing.id}`}
                          style={{
                            display: 'flex',
                            padding: '6px',
                            color: '#3b82f6',
                            borderRadius: '4px',
                            textDecoration: 'none'
                          }}
                          title="Edit"
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#eff6ff';
                            e.currentTarget.style.color = '#2563eb';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = '#3b82f6';
                          }}
                        >
                          <Edit size={18} />
                        </Link>
                        <button
                          onClick={() => setDeleteModal(listing.id)}
                          style={{
                            display: 'flex',
                            padding: '6px',
                            border: 'none',
                            background: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            borderRadius: '4px'
                          }}
                          title="Delete"
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#fef2f2';
                            e.currentTarget.style.color = '#dc2626';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = '#ef4444';
                          }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      <Modal
        isOpen={deleteModal !== null}
        onClose={() => setDeleteModal(null)}
        title="Hapus Listing"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ color: '#374151', fontSize: '14px', lineHeight: '1.5' }}>
            Apakah Anda yakin ingin menghapus listing ini? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button
              onClick={() => setDeleteModal(null)}
              style={{
                padding: '10px 20px',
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
              onClick={handleDelete}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 600,
                color: 'white',
                backgroundColor: '#ef4444',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
            >
              Hapus
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
