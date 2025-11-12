import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle, XCircle, Clock, Package } from 'lucide-react';
import Modal from '../components/Modal';
import {
  getOrder,
  getBankAccounts,
  createPaymentRecord,
  uploadPaymentProof,
  getPaymentProofsForOrder,
  formatCurrency
} from '../lib/api/marketplace';
import { ORDER_STATUS_LABELS } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import type { Order, BankAccount, PaymentProof } from '../lib/types';

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [paymentProofs, setPaymentProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadData, setUploadData] = useState({
    image_url: '',
    bank_account_id: '',
    transfer_date: new Date().toISOString().split('T')[0],
    transfer_amount: 0,
    sender_name: '',
    notes: ''
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (id) {
      loadOrder();
      loadBankAccounts();
      loadPaymentProofs();
    }
  }, [id]);

  const loadOrder = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await getOrder(id);
    if (data) {
      setOrder(data);
      setUploadData((prev) => ({ ...prev, transfer_amount: data.total_amount }));
    }
    setLoading(false);
  };

  const loadBankAccounts = async () => {
    const { data } = await getBankAccounts();
    if (data) {
      setBankAccounts(data);
    }
  };

  const loadPaymentProofs = async () => {
    if (!id) return;
    const { data } = await getPaymentProofsForOrder(id);
    if (data) {
      setPaymentProofs(data);
    }
  };

  const handleCreatePayment = async (bankId: string) => {
    if (!order) return;
    const { error } = await createPaymentRecord(order.id, bankId);
    if (error) {
      alert('Gagal membuat payment record');
    } else {
      loadOrder();
      setShowUploadModal(true);
    }
  };

  const handleUploadProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !user) return;

    if (!uploadData.image_url) {
      alert('Silakan masukkan URL gambar bukti transfer');
      return;
    }

    setUploading(true);
    const { error } = await uploadPaymentProof({
      payment_id: order.payment_provider_id || '',
      order_id: order.id,
      ...uploadData
    });

    if (error) {
      alert('Gagal upload bukti transfer: ' + (error as any).message);
    } else {
      setShowUploadModal(false);
      loadOrder();
      loadPaymentProofs();
    }
    setUploading(false);
  };

  if (loading) {
    return (
      <div>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div>
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">Order tidak ditemukan</p>
        </div>
      </div>
    );
  }

  const isBuyer = user?.id === order.buyer_id;
  const canUploadProof = isBuyer && order.status === 'pending' && order.payment_deadline;

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Kembali
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Order #{order.id.slice(0, 8)}
                </h1>
                <p className="text-gray-600 text-sm mt-1">
                  {new Date(order.created_at).toLocaleString('id-ID')}
                </p>
              </div>
              <span
                className={`px-4 py-2 rounded-full text-sm font-semibold ${
                  order.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : order.status === 'paid'
                    ? 'bg-blue-100 text-blue-800'
                    : order.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>

            {order.listing && (
              <div className="border-t border-gray-200 pt-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  Detail Produk
                </h2>
                <div className="flex gap-4">
                  <img
                    src={order.listing.images?.[0] || 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg'}
                    alt={order.listing.title}
                    className="w-24 h-24 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {order.listing.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {formatCurrency(order.listing.price_idr)} × {order.quantity}
                    </p>
                    <p className="text-lg font-bold text-blue-600 mt-2">
                      Total: {formatCurrency(order.total_amount)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Status Timeline
            </h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">Pesanan Dibuat</p>
                  <p className="text-sm text-gray-600">
                    {new Date(order.created_at).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              {order.status === 'pending' ? (
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">Menunggu Pembayaran</p>
                    {order.payment_deadline && (
                      <p className="text-sm text-gray-600">
                        Batas waktu: {new Date(order.payment_deadline).toLocaleString('id-ID')}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">Pembayaran Diterima</p>
                    <p className="text-sm text-gray-600">
                      {new Date(order.updated_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              )}

              {order.status === 'processing' && (
                <div className="flex items-start gap-3">
                  <Package className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">Pesanan Diproses</p>
                  </div>
                </div>
              )}

              {order.status === 'completed' && (
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900">Pesanan Selesai</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {paymentProofs.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Bukti Pembayaran
              </h2>
              <div className="space-y-4">
                {paymentProofs.map((proof) => (
                  <div key={proof.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex gap-4">
                      <img
                        src={proof.image_url}
                        alt="Bukti Transfer"
                        className="w-32 h-32 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-600">Bank:</span>
                            <p className="font-medium">
                              {proof.bank_account?.bank_name || '-'}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-600">Tanggal:</span>
                            <p className="font-medium">
                              {proof.transfer_date
                                ? new Date(proof.transfer_date).toLocaleDateString('id-ID')
                                : '-'}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-600">Jumlah:</span>
                            <p className="font-medium">
                              {proof.transfer_amount
                                ? formatCurrency(proof.transfer_amount)
                                : '-'}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-600">Pengirim:</span>
                            <p className="font-medium">{proof.sender_name || '-'}</p>
                          </div>
                        </div>
                        {proof.verified_at ? (
                          <div className="mt-3 flex items-center gap-2 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm font-medium">
                              Terverifikasi pada {new Date(proof.verified_at).toLocaleString('id-ID')}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-3 flex items-center gap-2 text-yellow-600">
                            <Clock className="w-4 h-4" />
                            <span className="text-sm font-medium">Menunggu verifikasi admin</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {canUploadProof && order.bank_account && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Instruksi Pembayaran
              </h2>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600 mb-1">Transfer ke:</p>
                  <p className="font-semibold text-gray-900">
                    {order.bank_account.bank_name}
                  </p>
                  <p className="font-mono text-lg font-bold text-blue-600">
                    {order.bank_account.account_number}
                  </p>
                  <p className="text-gray-700">
                    a.n. {order.bank_account.account_holder_name}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-200">
                  <p className="text-gray-600 mb-1">Jumlah Transfer:</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatCurrency(order.total_amount)}
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    ⚠️ Transfer dengan nominal TEPAT
                  </p>
                </div>

                {order.payment_deadline && (
                  <div className="pt-3 border-t border-gray-200">
                    <p className="text-gray-600 mb-1">Batas Waktu:</p>
                    <p className="font-semibold text-gray-900">
                      {new Date(order.payment_deadline).toLocaleString('id-ID')}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowUploadModal(true)}
                className="w-full mt-6 flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Upload className="w-5 h-5" />
                Upload Bukti Transfer
              </button>
            </div>
          )}

          {!order.bank_account && isBuyer && order.status === 'pending' && bankAccounts.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Pilih Bank Transfer
              </h2>
              <div className="space-y-2">
                {bankAccounts.map((bank) => (
                  <button
                    key={bank.id}
                    onClick={() => handleCreatePayment(bank.id)}
                    className="w-full text-left p-3 border border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <p className="font-semibold text-gray-900">{bank.bank_name}</p>
                    <p className="text-sm text-gray-600">{bank.account_number}</p>
                    <p className="text-xs text-gray-500">a.n. {bank.account_holder_name}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload Bukti Transfer"
      >
        <form onSubmit={handleUploadProof} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              URL Gambar Bukti Transfer *
            </label>
            <input
              type="url"
              value={uploadData.image_url}
              onChange={(e) => setUploadData({ ...uploadData, image_url: e.target.value })}
              required
              placeholder="https://..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">
              Upload gambar ke Supabase Storage atau image hosting lainnya
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bank Tujuan *
            </label>
            <select
              value={uploadData.bank_account_id}
              onChange={(e) => setUploadData({ ...uploadData, bank_account_id: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Pilih bank</option>
              {bankAccounts.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.bank_name} - {bank.account_number}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tanggal Transfer *
            </label>
            <input
              type="date"
              value={uploadData.transfer_date}
              onChange={(e) => setUploadData({ ...uploadData, transfer_date: e.target.value })}
              required
              max={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jumlah Transfer *
            </label>
            <input
              type="number"
              value={uploadData.transfer_amount}
              onChange={(e) =>
                setUploadData({ ...uploadData, transfer_amount: parseFloat(e.target.value) })
              }
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nama Pengirim *
            </label>
            <input
              type="text"
              value={uploadData.sender_name}
              onChange={(e) => setUploadData({ ...uploadData, sender_name: e.target.value })}
              required
              placeholder="Nama sesuai rekening pengirim"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Catatan</label>
            <textarea
              value={uploadData.notes}
              onChange={(e) => setUploadData({ ...uploadData, notes: e.target.value })}
              rows={2}
              placeholder="Transfer via m-banking, ATM, dll"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Mengupload...' : 'Upload Bukti'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
