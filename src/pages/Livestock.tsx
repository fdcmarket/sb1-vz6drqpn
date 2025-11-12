import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Eye, Search } from 'lucide-react';
import { Modal } from '../components/Modal';
import { LivestockForm } from '../components/LivestockForm';
import { getLivestockList, createLivestock, updateLivestock, deleteLivestock } from '../lib/api/livestock';
import { calculateAge, formatDate } from '../lib/utils';
import type { Livestock, LivestockFormData } from '../lib/types';
import { SPESIES_OPTIONS, STATUS_KESEHATAN_OPTIONS } from '../lib/types';

export function Livestock() {
  const navigate = useNavigate();
  const [livestock, setLivestock] = useState<Livestock[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedLivestock, setSelectedLivestock] = useState<Livestock | undefined>();
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterSpesies, setFilterSpesies] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  useEffect(() => {
    loadLivestock();
  }, []);

  const loadLivestock = async () => {
    setLoading(true);
    const response = await getLivestockList();
    if (response.data) {
      setLivestock(response.data);
    } else if (response.error) {
      showNotification('error', response.error);
    }
    setLoading(false);
  };

  const filteredLivestock = useMemo(() => {
    let filtered = [...livestock];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.nama.toLowerCase().includes(query) ||
          (item.kode_ternak && item.kode_ternak.toLowerCase().includes(query)) ||
          item.lokasi_kandang.toLowerCase().includes(query)
      );
    }

    if (filterSpesies) {
      filtered = filtered.filter((item) => item.spesies === filterSpesies);
    }

    if (filterStatus) {
      filtered = filtered.filter((item) => item.status_kesehatan === filterStatus);
    }

    return filtered;
  }, [livestock, searchQuery, filterSpesies, filterStatus]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleOpenCreateModal = () => {
    setModalMode('create');
    setSelectedLivestock(undefined);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: Livestock) => {
    setModalMode('edit');
    setSelectedLivestock(item);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedLivestock(undefined);
  };

  const handleSubmit = async (formData: LivestockFormData) => {
    let response;

    if (modalMode === 'create') {
      response = await createLivestock(formData);
    } else if (selectedLivestock) {
      response = await updateLivestock(selectedLivestock.id, formData);
    }

    if (response?.error) {
      showNotification('error', response.error);
    } else {
      showNotification(
        'success',
        modalMode === 'create' ? 'Ternak berhasil ditambahkan' : 'Data ternak berhasil diperbarui'
      );
      handleCloseModal();
      loadLivestock();
    }
  };

  const handleDelete = async (item: Livestock) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus ternak "${item.nama}"?\n\nData yang dihapus tidak dapat dikembalikan.`
    );

    if (!confirmed) return;

    const response = await deleteLivestock(item.id);

    if (response.error) {
      showNotification('error', response.error);
    } else {
      showNotification('success', 'Ternak berhasil dihapus');
      loadLivestock();
    }
  };

  const handleViewDetail = (id: string) => {
    navigate(`/livestock/${id}`);
  };

  return (
    <div>
      {/* Notification Toast */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 100,
            padding: '16px 20px',
            borderRadius: '8px',
            backgroundColor: notification.type === 'success' ? '#d1fae5' : '#fee2e2',
            border: `1px solid ${notification.type === 'success' ? '#86efac' : '#fca5a5'}`,
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            maxWidth: '400px',
            animation: 'slideInRight 0.3s ease-out'
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              fontWeight: 500,
              color: notification.type === 'success' ? '#065f46' : '#991b1b'
            }}
          >
            {notification.message}
          </p>
        </div>
      )}

      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#111827',
            margin: 0
          }}
        >
          Manajemen Ternak
        </h1>
      </div>

      {/* White Card Container */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
          padding: '24px'
        }}
      >
        {/* Search and Filter Row */}
        <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Search Box */}
            <div style={{ flex: '1 1 420px', minWidth: '180px', maxWidth: '100%', position: 'relative', boxSizing: 'border-box' }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#9ca3af'
                }}
              />
              <input
                type="text"
                placeholder="Cari ternak (nama, kode, atau lokasi)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 40px',
                  fontSize: '14px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#16a34a')}
                onBlur={(e) => (e.target.style.borderColor = '#d1d5db')}
              />
            </div>

            {/* Filter Spesies */}
            <select
              value={filterSpesies}
              onChange={(e) => setFilterSpesies(e.target.value)}
              style={{
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer',
                minWidth: '160px',
                flex: '0 0 160px',
                boxSizing: 'border-box'
              }}
            >
              <option value="">Semua Spesies</option>
              {SPESIES_OPTIONS.map((option) => (
                <option key={option} value={option.toLowerCase()}>
                  {option}
                </option>
              ))}
            </select>

            {/* Filter Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer',
                minWidth: '150px',
                flex: '0 0 150px',
                boxSizing: 'border-box'
              }}
            >
              <option value="">Semua Status</option>
              {STATUS_KESEHATAN_OPTIONS.map((option) => (
                <option key={option} value={option.toLowerCase()}>
                  {option}
                </option>
              ))}
            </select>

            {/* Add Button */}
            <button
              onClick={handleOpenCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 600,
                borderRadius: '8px',
                color: 'white',
                backgroundColor: '#16a34a',
                border: 'none',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
                marginLeft: 'auto'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#15803d')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#16a34a')}
            >
              <Plus size={18} />
              <span>Tambah Ternak</span>
            </button>
          </div>

          {/* Results Count */}
          {(searchQuery || filterSpesies || filterStatus) && (
            <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>
              Menampilkan {filteredLivestock.length} dari {livestock.length} ternak
            </p>
          )}
        </div>

        {/* Table */}
        {loading ? (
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
        ) : filteredLivestock.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                minWidth: '900px',
                borderCollapse: 'collapse',
                fontSize: '14px',
                tableLayout: 'fixed'
              }}
            >
              <colgroup>
                <col style={{ width: '150px' }} />
                <col style={{ width: '100px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '100px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '150px' }} />
                <col style={{ width: '140px' }} />
                <col style={{ width: '180px' }} />
                <col style={{ width: '120px' }} />
              </colgroup>
              <thead>
                <tr style={{ backgroundColor: '#111827' }}>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Nama</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Kode</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Spesies</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Jenis Kelamin</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Berat (kg)</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Umur</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Status Kesehatan</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Lokasi</th>
                  <th style={{ padding: '12px 12px', textAlign: 'left', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Terakhir Diupdate</th>
                  <th style={{ padding: '12px 12px', textAlign: 'center', fontWeight: 'bold', color: 'white', borderBottom: '1px solid #e5e7eb' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredLivestock.map((item) => (
                  <tr
                    key={item.id}
                    style={{
                      backgroundColor: 'white',
                      borderBottom: '1px solid #e5e7eb',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                  >
                    <td style={{ padding: '12px 12px', color: '#111827', fontWeight: 500 }}>{item.nama}</td>
                    <td style={{ padding: '12px 12px', color: '#6b7280' }}>{item.kode_ternak || '-'}</td>
                    <td style={{ padding: '12px 12px', color: '#111827', textTransform: 'capitalize' }}>{item.spesies}</td>
                    <td style={{ padding: '12px 12px', color: '#111827', textTransform: 'capitalize' }}>{item.jenis_kelamin}</td>
                    <td style={{ padding: '12px 12px', color: '#111827' }}>{item.berat_badan}</td>
                    <td style={{ padding: '12px 12px', color: '#2563eb', fontWeight: 500 }}>{calculateAge(item.tanggal_lahir)}</td>
                    <td style={{ padding: '12px 12px' }}>
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          ...(item.status_kesehatan === 'sehat'
                            ? { backgroundColor: '#d1fae5', color: '#065f46' }
                            : item.status_kesehatan === 'sakit'
                            ? { backgroundColor: '#fee2e2', color: '#991b1b' }
                            : { backgroundColor: '#fed7aa', color: '#9a3412' })
                        }}
                      >
                        {item.status_kesehatan}
                      </span>
                    </td>
                    <td style={{ padding: '12px 12px', color: '#111827' }}>{item.lokasi_kandang}</td>
                    <td style={{ padding: '12px 12px', color: '#6b7280', fontSize: '13px' }}>
                      {formatDate(item.updated_at || item.created_at)}
                    </td>
                    <td style={{ padding: '12px 12px' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => handleViewDetail(item.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#d1fae5',
                            color: '#16a34a',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#bbf7d0')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#d1fae5')}
                          title="Detail"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#dbeafe',
                            color: '#2563eb',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#bfdbfe')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#dbeafe')}
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#fee2e2',
                            color: '#dc2626',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fecaca')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fee2e2')}
                          title="Hapus"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '48px 0',
              color: '#9ca3af'
            }}
          >
            <p style={{ fontSize: '14px', margin: 0 }}>
              {livestock.length === 0
                ? 'Belum ada data ternak. Silakan tambahkan ternak baru.'
                : 'Tidak ada hasil yang sesuai dengan pencarian atau filter.'}
            </p>
          </div>
        )}
      </div>

      {/* Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={modalMode === 'create' ? 'Tambah Ternak Baru' : 'Edit Data Ternak'}
        maxWidth="700px"
      >
        <LivestockForm
          mode={modalMode}
          initialValues={selectedLivestock}
          onSubmit={handleSubmit}
          onCancel={handleCloseModal}
        />
      </Modal>

      <style>{`
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(100px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}
