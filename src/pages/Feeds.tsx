import { useEffect, useState } from 'react';
import { Calendar, Plus, CheckCircle, XCircle, Edit2, Trash2, Search, Filter, Clock, Package } from 'lucide-react';
import { Modal } from '../components/Modal';
import { FeedForm } from '../components/FeedForm';
import type { FeedSchedule, FeedScheduleFormData } from '../lib/types';
import {
  getFeedSchedules,
  createFeedSchedule,
  updateFeedSchedule,
  deleteFeedSchedule,
  markScheduleCompleted,
  markScheduleSkipped,
  formatScheduleDateTime
} from '../lib/api/feeds';

export function Feeds() {
  const [schedules, setSchedules] = useState<FeedSchedule[]>([]);
  const [filteredSchedules, setFilteredSchedules] = useState<FeedSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedSchedule, setSelectedSchedule] = useState<FeedSchedule | undefined>();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadSchedules();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    applyFilters();
  }, [schedules, searchTerm, filterStatus]);

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const { data, error } = await getFeedSchedules({
        search: searchTerm,
        status: filterStatus || undefined
      });
      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error loading schedules:', error);
      showToast('Gagal memuat data jadwal', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...schedules];

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter((schedule) => {
        const livestock = schedule.livestock as any;
        return (
          livestock?.nama?.toLowerCase().includes(searchLower) ||
          livestock?.kode_ternak?.toLowerCase().includes(searchLower) ||
          livestock?.lokasi_kandang?.toLowerCase().includes(searchLower) ||
          schedule.jenis_pakan?.toLowerCase().includes(searchLower)
        );
      });
    }

    if (filterStatus) {
      filtered = filtered.filter(s => s.status === filterStatus);
    }

    setFilteredSchedules(filtered);
    setCurrentPage(1);
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const handleOpenCreateModal = () => {
    setModalMode('create');
    setSelectedSchedule(undefined);
    setShowModal(true);
  };

  const handleOpenEditModal = (schedule: FeedSchedule) => {
    setModalMode('edit');
    setSelectedSchedule(schedule);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedSchedule(undefined);
  };

  const handleSubmit = async (data: FeedScheduleFormData) => {
    try {
      if (modalMode === 'create') {
        const { error } = await createFeedSchedule(data);
        if (error) throw error;
        showToast('Jadwal berhasil ditambahkan', 'success');
      } else if (selectedSchedule) {
        const { error } = await updateFeedSchedule(selectedSchedule.id, data);
        if (error) throw error;
        showToast('Jadwal berhasil diperbarui', 'success');
      }

      handleCloseModal();
      await loadSchedules();
    } catch (error: any) {
      console.error('Error saving schedule:', error);
      showToast(error.message || 'Gagal menyimpan jadwal', 'error');
      throw error;
    }
  };

  const handleMarkCompleted = async (schedule: FeedSchedule) => {
    if (!confirm(`Tandai jadwal pakan untuk ${(schedule.livestock as any)?.nama} sebagai selesai?`)) {
      return;
    }

    try {
      const { error } = await markScheduleCompleted(schedule.id, {
        actual_quantity: schedule.jumlah_pakan
      });
      if (error) throw error;

      showToast('Jadwal ditandai selesai', 'success');
      await loadSchedules();
    } catch (error) {
      console.error('Error marking completed:', error);
      showToast('Gagal menandai sebagai selesai', 'error');
    }
  };

  const handleMarkSkipped = async (schedule: FeedSchedule) => {
    const notes = prompt(`Alasan melewati jadwal untuk ${(schedule.livestock as any)?.nama}?`);
    if (notes === null) return;

    try {
      const { error } = await markScheduleSkipped(schedule.id, notes || 'Dilewati');
      if (error) throw error;

      showToast('Jadwal ditandai dilewati', 'success');
      await loadSchedules();
    } catch (error) {
      console.error('Error marking skipped:', error);
      showToast('Gagal menandai sebagai dilewati', 'error');
    }
  };

  const handleDelete = async (schedule: FeedSchedule) => {
    if (!confirm(`Hapus jadwal pakan untuk ${(schedule.livestock as any)?.nama}?\n\nData ini akan dihapus permanen.`)) {
      return;
    }

    try {
      const { error } = await deleteFeedSchedule(schedule.id);
      if (error) throw error;

      showToast('Jadwal berhasil dihapus', 'success');
      await loadSchedules();
    } catch (error) {
      console.error('Error deleting schedule:', error);
      showToast('Gagal menghapus jadwal', 'error');
    }
  };

  const completedCount = schedules.filter(s => s.status === 'completed').length;
  const scheduledCount = schedules.filter(s => s.status === 'scheduled' || s.status === 'pending').length;
  const skippedCount = schedules.filter(s => s.status === 'skipped').length;

  const totalPages = Math.ceil(filteredSchedules.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSchedules = filteredSchedules.slice(startIndex, startIndex + itemsPerPage);

  const getStatusBadge = (status: string) => {
    const styles = {
      completed: { bg: '#d1fae5', color: '#065f46', text: 'Selesai' },
      scheduled: { bg: '#dbeafe', color: '#1e40af', text: 'Terjadwal' },
      pending: { bg: '#fef3c7', color: '#92400e', text: 'Pending' },
      skipped: { bg: '#fee2e2', color: '#991b1b', text: 'Dilewati' }
    };

    const style = styles[status as keyof typeof styles] || styles.pending;

    return (
      <span style={{
        display: 'inline-block',
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: style.bg,
        color: style.color
      }}>
        {style.text}
      </span>
    );
  };

  return (
    <div>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 1000,
            padding: '12px 20px',
            borderRadius: '8px',
            backgroundColor: toast.type === 'success' ? '#10b981' : '#ef4444',
            color: 'white',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{
          fontSize: '28px',
          fontWeight: 'bold',
          color: '#111827',
          margin: 0
        }}>
          Jadwal Pemberian Pakan
        </h1>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Selesai</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#10b981', margin: 0 }}>{completedCount}</p>
            </div>
            <CheckCircle size={32} style={{ color: '#10b981', opacity: 0.5 }} />
          </div>
        </div>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Terjadwal</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#3b82f6', margin: 0 }}>{scheduledCount}</p>
            </div>
            <Clock size={32} style={{ color: '#3b82f6', opacity: 0.5 }} />
          </div>
        </div>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          padding: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Terlewat</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#ef4444', margin: 0 }}>{skippedCount}</p>
            </div>
            <XCircle size={32} style={{ color: '#ef4444', opacity: 0.5 }} />
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        padding: '24px'
      }}>
        {/* Toolbar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', gap: '12px', flex: '1', minWidth: '300px' }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: '1', maxWidth: '400px' }}>
              <Search size={18} style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9ca3af'
              }} />
              <input
                type="text"
                placeholder="Cari ternak, kode, atau lokasi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 40px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = '#16a34a'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              />
            </div>

            {/* Filter Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              <option value="">Semua Status</option>
              <option value="scheduled">Terjadwal</option>
              <option value="completed">Selesai</option>
              <option value="skipped">Terlewat</option>
            </select>
          </div>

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
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#15803d'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
          >
            <Plus size={18} />
            <span>Tambah Jadwal</span>
          </button>
        </div>

        {/* Content */}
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
        ) : paginatedSchedules.length > 0 ? (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                minWidth: '1000px',
                borderCollapse: 'collapse',
                fontSize: '14px'
              }}>
                <thead>
                  <tr style={{ backgroundColor: '#111827' }}>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Tanggal/Waktu</th>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Nama Ternak</th>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Kode</th>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Jumlah (kg)</th>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Status</th>
                    <th style={{
                      padding: '12px 16px',
                      textAlign: 'center',
                      fontWeight: 'bold',
                      color: 'white'
                    }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSchedules.map((schedule) => {
                    const livestock = schedule.livestock as any;
                    return (
                      <tr
                        key={schedule.id}
                        style={{
                          backgroundColor: 'white',
                          borderBottom: '1px solid #e5e7eb',
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                      >
                        <td style={{ padding: '12px 16px', color: '#111827', fontWeight: 500 }}>
                          {formatScheduleDateTime(schedule.tanggal, schedule.waktu_pemberian)}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#111827' }}>
                          {livestock?.nama || '-'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#6b7280', fontFamily: 'monospace' }}>
                          {livestock?.kode_ternak || '-'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#111827' }}>
                          {schedule.jumlah_pakan} kg
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {getStatusBadge(schedule.status)}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            {schedule.status === 'scheduled' && (
                              <>
                                <button
                                  onClick={() => handleMarkCompleted(schedule)}
                                  style={{
                                    padding: '5px 10px',
                                    fontSize: '12px',
                                    border: '1px solid #10b981',
                                    borderRadius: '6px',
                                    backgroundColor: 'white',
                                    color: '#10b981',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                  title="Tandai Selesai"
                                >
                                  <CheckCircle size={12} />
                                </button>
                                <button
                                  onClick={() => handleMarkSkipped(schedule)}
                                  style={{
                                    padding: '5px 10px',
                                    fontSize: '12px',
                                    border: '1px solid #f59e0b',
                                    borderRadius: '6px',
                                    backgroundColor: 'white',
                                    color: '#f59e0b',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                  title="Lewati"
                                >
                                  <XCircle size={12} />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleOpenEditModal(schedule)}
                              style={{
                                padding: '5px 10px',
                                fontSize: '12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '6px',
                                backgroundColor: 'white',
                                color: '#374151',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title="Edit"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              onClick={() => handleDelete(schedule)}
                              style={{
                                padding: '5px 10px',
                                fontSize: '12px',
                                border: '1px solid #fca5a5',
                                borderRadius: '6px',
                                backgroundColor: 'white',
                                color: '#dc2626',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                              title="Hapus"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                marginTop: '20px'
              }}>
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                    color: currentPage === 1 ? '#9ca3af' : '#374151',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Sebelumnya
                </button>
                <span style={{ color: '#6b7280', fontSize: '14px' }}>
                  Halaman {currentPage} dari {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: '8px 16px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                    color: currentPage === totalPages ? '#9ca3af' : '#374151',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Selanjutnya
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '48px 0',
            color: '#9ca3af'
          }}>
            <Calendar style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.3 }} />
            <p style={{ fontSize: '16px', fontWeight: 500, color: '#6b7280', marginBottom: '8px' }}>
              {searchTerm || filterStatus ? 'Tidak ada jadwal yang cocok' : 'Belum ada jadwal pakan'}
            </p>
            <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>
              {searchTerm || filterStatus ? 'Coba ubah filter pencarian' : 'Klik tombol "Tambah Jadwal" untuk membuat jadwal baru'}
            </p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title={modalMode === 'create' ? 'Tambah Jadwal Pakan' : 'Edit Jadwal Pakan'}
        >
          <FeedForm
            mode={modalMode}
            initialValues={selectedSchedule}
            onSubmit={handleSubmit}
            onCancel={handleCloseModal}
          />
        </Modal>
      )}
    </div>
  );
}
