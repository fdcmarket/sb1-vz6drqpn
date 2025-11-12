import { useEffect, useState } from 'react';
import { Radio, Plus, Edit2, Trash2, Activity } from 'lucide-react';
import { Modal } from '../components/Modal';
import { DeviceForm } from '../components/DeviceForm';
import type { IoTDevice, IoTDeviceFormData } from '../lib/types';
import {
  getDeviceList,
  createDevice,
  updateDevice,
  deleteDevice,
  formatLastSeen
} from '../lib/api/iot';

export function IoTDevices() {
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedDevice, setSelectedDevice] = useState<IoTDevice | undefined>();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadDevices();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDevices = async () => {
    setLoading(true);
    try {
      const { data, error } = await getDeviceList();
      if (error) throw error;
      setDevices(data || []);
    } catch (error) {
      console.error('Error loading devices:', error);
      showToast('Gagal memuat data devices', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const handleOpenCreateModal = () => {
    setModalMode('create');
    setSelectedDevice(undefined);
    setShowModal(true);
  };

  const handleOpenEditModal = (device: IoTDevice) => {
    setModalMode('edit');
    setSelectedDevice(device);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedDevice(undefined);
  };

  const handleSubmit = async (data: IoTDeviceFormData) => {
    try {
      if (modalMode === 'create') {
        const { error } = await createDevice(data);
        if (error) throw error;
        showToast('Device berhasil ditambahkan', 'success');
      } else if (selectedDevice) {
        const { error } = await updateDevice(selectedDevice.id, data);
        if (error) throw error;
        showToast('Device berhasil diperbarui', 'success');
      }

      handleCloseModal();
      await loadDevices();
    } catch (error: any) {
      console.error('Error saving device:', error);
      showToast(error.message || 'Gagal menyimpan device', 'error');
      throw error;
    }
  };

  const handleDelete = async (device: IoTDevice) => {
    if (!confirm(`Hapus device "${device.name}"?\n\nSemua log data dari device ini akan ikut terhapus.`)) {
      return;
    }

    try {
      const { error } = await deleteDevice(device.id);
      if (error) throw error;

      showToast('Device berhasil dihapus', 'success');
      await loadDevices();
    } catch (error) {
      console.error('Error deleting device:', error);
      showToast('Gagal menghapus device', 'error');
    }
  };

  const onlineCount = devices.filter(d => d.status === 'online').length;
  const offlineCount = devices.length - onlineCount;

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
            fontWeight: 500,
            animation: 'slideIn 0.3s ease-out'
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
          IoT Devices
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
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Total Devices</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#111827', margin: 0 }}>{devices.length}</p>
            </div>
            <Radio size={32} style={{ color: '#6b7280', opacity: 0.3 }} />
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
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Online</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#10b981', margin: 0 }}>{onlineCount}</p>
            </div>
            <Activity size={32} style={{ color: '#10b981', opacity: 0.5 }} />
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
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, marginBottom: '8px' }}>Offline</p>
              <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#ef4444', margin: 0 }}>{offlineCount}</p>
            </div>
            <Activity size={32} style={{ color: '#ef4444', opacity: 0.5 }} />
          </div>
        </div>
      </div>

      {/* White Card Container */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        padding: '24px'
      }}>
        {/* Add Button */}
        <div style={{ marginBottom: '20px' }}>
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
            <span>Tambah Device</span>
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
        ) : devices.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              minWidth: '900px',
              borderCollapse: 'collapse',
              fontSize: '14px'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#111827' }}>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Device ID</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Nama</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Tipe</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Lokasi</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Status</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'left',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Last Seen</th>
                  <th style={{
                    padding: '12px 16px',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    color: 'white',
                    borderBottom: '1px solid #e5e7eb'
                  }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr
                    key={device.id}
                    style={{
                      backgroundColor: 'white',
                      borderBottom: '1px solid #e5e7eb',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                  >
                    <td style={{
                      padding: '12px 16px',
                      color: '#374151',
                      fontFamily: 'monospace',
                      fontSize: '13px'
                    }}>{device.device_id}</td>
                    <td style={{
                      padding: '12px 16px',
                      color: '#111827',
                      fontWeight: 500
                    }}>{device.name}</td>
                    <td style={{
                      padding: '12px 16px',
                      color: '#6b7280'
                    }}>{device.device_type ? device.device_type.replace(/_/g, ' ').toUpperCase() : '-'}</td>
                    <td style={{
                      padding: '12px 16px',
                      color: '#111827'
                    }}>{device.location || '-'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 600,
                        ...(device.status === 'online' ? {
                          backgroundColor: '#d1fae5',
                          color: '#065f46'
                        } : {
                          backgroundColor: '#fee2e2',
                          color: '#991b1b'
                        })
                      }}>
                        <span style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          backgroundColor: device.status === 'online' ? '#10b981' : '#ef4444'
                        }} />
                        {device.status === 'online' ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td style={{
                      padding: '12px 16px',
                      color: '#6b7280',
                      fontSize: '13px'
                    }}>
                      {formatLastSeen(device.last_seen)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          onClick={() => handleOpenEditModal(device)}
                          style={{
                            padding: '6px 12px',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            backgroundColor: 'white',
                            color: '#374151',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#f3f4f6';
                            e.currentTarget.style.borderColor = '#9ca3af';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'white';
                            e.currentTarget.style.borderColor = '#d1d5db';
                          }}
                        >
                          <Edit2 size={14} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(device)}
                          style={{
                            padding: '6px 12px',
                            border: '1px solid #fca5a5',
                            borderRadius: '6px',
                            backgroundColor: 'white',
                            color: '#dc2626',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#fef2f2';
                            e.currentTarget.style.borderColor = '#ef4444';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'white';
                            e.currentTarget.style.borderColor = '#fca5a5';
                          }}
                        >
                          <Trash2 size={14} />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '48px 0',
            color: '#9ca3af'
          }}>
            <Radio style={{ width: '48px', height: '48px', margin: '0 auto 12px', opacity: 0.3 }} />
            <p style={{ fontSize: '16px', fontWeight: 500, color: '#6b7280', marginBottom: '8px' }}>Belum ada device IoT</p>
            <p style={{ fontSize: '14px', color: '#9ca3af', margin: 0 }}>Klik tombol "Tambah Device" untuk mendaftarkan device baru</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title={modalMode === 'create' ? 'Tambah Device Baru' : 'Edit Device'}
        >
          <DeviceForm
            mode={modalMode}
            initialValues={selectedDevice}
            onSubmit={handleSubmit}
            onCancel={handleCloseModal}
          />
        </Modal>
      )}
    </div>
  );
}
