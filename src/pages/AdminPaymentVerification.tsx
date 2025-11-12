import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Eye, Clock } from 'lucide-react';
import Modal from '../components/Modal';
import {
  getPendingPaymentProofs,
  verifyPaymentProof,
  formatCurrency
} from '../lib/api/marketplace';
import type { PaymentProof } from '../lib/types';

export default function AdminPaymentVerification() {
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProof, setSelectedProof] = useState<PaymentProof | null>(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadProofs();
  }, []);

  const loadProofs = async () => {
    setLoading(true);
    const { data } = await getPendingPaymentProofs({ limit: 100 });
    if (data) {
      setProofs(data);
    }
    setLoading(false);
  };

  const handleVerify = async (approved: boolean) => {
    if (!selectedProof) return;

    if (!approved && !verificationNotes.trim()) {
      alert('Silakan berikan alasan penolakan');
      return;
    }

    setVerifying(true);
    const { error } = await verifyPaymentProof(
      selectedProof.id,
      approved,
      verificationNotes || undefined
    );

    if (error) {
      alert('Gagal memverifikasi pembayaran: ' + (error as any).message);
    } else {
      setSelectedProof(null);
      setVerificationNotes('');
      loadProofs();
    }
    setVerifying(false);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Verifikasi Pembayaran</h1>
        <p className="text-gray-600 mt-1">
          Review dan verifikasi bukti transfer dari pembeli
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : proofs.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">
            Tidak ada bukti pembayaran yang menunggu verifikasi
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Order ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jumlah
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pengirim
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Diupload
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {proofs.map((proof) => (
                <tr key={proof.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-mono text-gray-900">
                      #{proof.order_id.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm">
                      <div className="font-medium text-gray-900">
                        {proof.bank_account?.bank_name || '-'}
                      </div>
                      <div className="text-gray-500">
                        {proof.bank_account?.account_number || '-'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {proof.transfer_date
                      ? new Date(proof.transfer_date).toLocaleDateString('id-ID')
                      : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {proof.transfer_amount ? formatCurrency(proof.transfer_amount) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {proof.sender_name || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(proof.created_at).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => setSelectedProof(proof)}
                      className="text-blue-600 hover:text-blue-900"
                      title="Review"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={selectedProof !== null}
        onClose={() => {
          setSelectedProof(null);
          setVerificationNotes('');
        }}
        title="Verifikasi Bukti Pembayaran"
      >
        {selectedProof && (
          <div className="space-y-6">
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <h3 className="font-semibold text-gray-900 mb-3">Informasi Order</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Order ID:</span>
                  <p className="font-mono font-medium">#{selectedProof.order_id.slice(0, 8)}</p>
                </div>
                <div>
                  <span className="text-gray-600">Diupload:</span>
                  <p className="font-medium">
                    {new Date(selectedProof.created_at).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Bukti Transfer</h3>
              <img
                src={selectedProof.image_url}
                alt="Bukti Transfer"
                className="w-full rounded-lg border border-gray-300"
              />
            </div>

            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Detail Transfer</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Bank Tujuan:</span>
                  <span className="font-medium">
                    {selectedProof.bank_account?.bank_name || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Nomor Rekening:</span>
                  <span className="font-mono font-medium">
                    {selectedProof.bank_account?.account_number || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tanggal Transfer:</span>
                  <span className="font-medium">
                    {selectedProof.transfer_date
                      ? new Date(selectedProof.transfer_date).toLocaleDateString('id-ID')
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Jumlah Transfer:</span>
                  <span className="font-bold text-blue-600">
                    {selectedProof.transfer_amount
                      ? formatCurrency(selectedProof.transfer_amount)
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Nama Pengirim:</span>
                  <span className="font-medium">{selectedProof.sender_name || '-'}</span>
                </div>
                {selectedProof.notes && (
                  <div className="pt-2 border-t border-gray-200">
                    <span className="text-gray-600">Catatan:</span>
                    <p className="font-medium mt-1">{selectedProof.notes}</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Catatan Verifikasi (wajib untuk penolakan)
              </label>
              <textarea
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                rows={3}
                placeholder="Tuliskan catatan verifikasi atau alasan penolakan..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => handleVerify(false)}
                disabled={verifying}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <XCircle className="w-5 h-5" />
                {verifying ? 'Memproses...' : 'Tolak'}
              </button>
              <button
                onClick={() => handleVerify(true)}
                disabled={verifying}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <CheckCircle className="w-5 h-5" />
                {verifying ? 'Memproses...' : 'Setujui'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
