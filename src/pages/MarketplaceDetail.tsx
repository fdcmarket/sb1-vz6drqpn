import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Tag, Calendar, Weight, MapPin, ShoppingCart, Minus, Plus } from 'lucide-react';
import { getListing, createOrder, formatCurrency } from '../lib/api/marketplace';
import { SALE_TYPE_LABELS } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import type { Listing } from '../lib/types';

export default function MarketplaceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [purchasing, setPurchasing] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (id) {
      loadListing();
    }
  }, [id]);

  const loadListing = async () => {
    if (!id) return;
    setLoading(true);
    const { data } = await getListing(id);
    if (data) {
      setListing(data);
    }
    setLoading(false);
  };

  const handlePurchase = async () => {
    if (!user || !listing) return;

    if (listing.stock < quantity) {
      alert('Stok tidak mencukupi');
      return;
    }

    setPurchasing(true);
    const { data, error } = await createOrder({
      buyer_id: user.id,
      listing_id: listing.id,
      quantity,
      payment_method: 'bank_transfer'
    });

    if (error) {
      alert('Gagal membuat pesanan: ' + (error as any).message);
    } else if (data) {
      navigate(`/orders/${data.id}`);
    }
    setPurchasing(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16" role="status" aria-live="polite">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mb-4"></div>
        <p className="text-neutral-600 font-medium">Memuat detail listing...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-12">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-neutral-100 flex items-center justify-center">
            <ShoppingCart className="w-8 h-8 text-neutral-400" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">Listing Tidak Ditemukan</h2>
          <p className="text-neutral-600 mb-6">Listing yang Anda cari tidak tersedia atau telah dihapus.</p>
          <button
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center px-5 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Kembali ke Marketplace
          </button>
        </div>
      </div>
    );
  }

  const images = listing.images && listing.images.length > 0
    ? listing.images
    : ['https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg'];

  const totalPrice = listing.price_idr * quantity;
  const isOwnListing = user?.id === listing.seller_id;

  return (
    <div>
      {/* Breadcrumb Navigation */}
      <nav className="mb-6" aria-label="Breadcrumb">
        <button
          onClick={() => navigate('/marketplace')}
          className="inline-flex items-center gap-2 text-neutral-600 hover:text-primary-600 focus:outline-none focus:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span className="font-medium">Kembali ke Marketplace</span>
        </button>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Images */}
        <div className="space-y-4">
          {/* Main Image */}
          <div className="relative bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden aspect-square">
            <img
              src={images[selectedImage]}
              alt={`${listing.title} - Gambar ${selectedImage + 1}`}
              className="w-full h-full object-cover"
            />
            {listing.stock === 0 && (
              <div className="absolute inset-0 bg-neutral-900 bg-opacity-60 flex items-center justify-center">
                <span className="bg-red-600 text-white px-6 py-3 rounded-lg font-bold text-lg shadow-lg">
                  Stok Habis
                </span>
              </div>
            )}
            <div className="absolute top-4 right-4 flex flex-col gap-2 items-end">
              {listing.sale_type.map((type) => (
                <span
                  key={type}
                  className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold shadow-md ${
                    type === 'sell_now'
                      ? 'bg-primary-500 text-white'
                      : 'bg-secondary-500 text-white'
                  }`}
                >
                  {SALE_TYPE_LABELS[type]}
                </span>
              ))}
            </div>
          </div>

          {/* Thumbnail Gallery */}
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                    selectedImage === idx
                      ? 'border-primary-600 shadow-md'
                      : 'border-neutral-200 hover:border-primary-300'
                  }`}
                  aria-label={`Lihat gambar ${idx + 1}`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Details */}
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <h1 className="text-3xl font-bold text-neutral-900 mb-3">
              {listing.title}
            </h1>

            {listing.livestock && (
              <div className="flex items-center gap-2 text-neutral-600 mb-4">
                <Tag className="w-5 h-5 text-primary-600" aria-hidden="true" />
                <span className="font-medium">{listing.livestock.kode_ternak || listing.livestock.nama}</span>
              </div>
            )}

            {/* Price */}
            <div className="mb-4 pb-4 border-b border-neutral-200">
              <p className="text-sm text-neutral-600 mb-1">Harga per unit</p>
              <p className="text-4xl font-bold text-primary-600">
                {formatCurrency(listing.price_idr)}
              </p>
            </div>

            {/* Stock */}
            {listing.stock > 0 ? (
              <p className="text-sm text-neutral-600">
                Stok tersedia: <span className="font-bold text-neutral-900">{listing.stock} unit</span>
              </p>
            ) : (
              <p className="text-sm font-semibold text-red-600">Stok habis</p>
            )}
          </div>

          {/* Description */}
          {listing.description && (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
              <h2 className="text-lg font-bold text-neutral-900 mb-3">Deskripsi</h2>
              <p className="text-neutral-700 leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </div>
          )}

          {/* Livestock Details */}
          {listing.livestock && (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
              <h2 className="text-lg font-bold text-neutral-900 mb-4">Detail Ternak</h2>
              <dl className="space-y-3">
                {listing.livestock.jenis && (
                  <div className="flex items-center">
                    <dt className="flex items-center text-sm text-neutral-600 w-32">
                      <Tag className="w-4 h-4 mr-2" aria-hidden="true" />
                      Jenis
                    </dt>
                    <dd className="text-sm font-medium text-neutral-900">{listing.livestock.jenis}</dd>
                  </div>
                )}
                {listing.livestock.usia && (
                  <div className="flex items-center">
                    <dt className="flex items-center text-sm text-neutral-600 w-32">
                      <Calendar className="w-4 h-4 mr-2" aria-hidden="true" />
                      Usia
                    </dt>
                    <dd className="text-sm font-medium text-neutral-900">{listing.livestock.usia} bulan</dd>
                  </div>
                )}
                {listing.livestock.berat && (
                  <div className="flex items-center">
                    <dt className="flex items-center text-sm text-neutral-600 w-32">
                      <Weight className="w-4 h-4 mr-2" aria-hidden="true" />
                      Berat
                    </dt>
                    <dd className="text-sm font-medium text-neutral-900">{listing.livestock.berat} kg</dd>
                  </div>
                )}
                {listing.livestock.lokasi_kandang && (
                  <div className="flex items-center">
                    <dt className="flex items-center text-sm text-neutral-600 w-32">
                      <MapPin className="w-4 h-4 mr-2" aria-hidden="true" />
                      Lokasi
                    </dt>
                    <dd className="text-sm font-medium text-neutral-900">{listing.livestock.lokasi_kandang}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Purchase Section */}
          {!isOwnListing && (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6 sticky top-4">
              <h2 className="text-lg font-bold text-neutral-900 mb-4">Beli Sekarang</h2>

              {/* Quantity Selector */}
              <div className="mb-4">
                <label htmlFor="quantity" className="block text-sm font-medium text-neutral-700 mb-2">
                  Jumlah
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="p-2 rounded-lg border border-neutral-300 hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.min(listing.stock, parseInt(e.target.value) || 1)))}
                    className="w-20 text-center px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                    min="1"
                    max={listing.stock}
                    aria-label="Jumlah pembelian"
                  />
                  <button
                    onClick={() => setQuantity(Math.min(listing.stock, quantity + 1))}
                    disabled={quantity >= listing.stock}
                    className="p-2 rounded-lg border border-neutral-300 hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Total Price */}
              <div className="mb-6 p-4 bg-neutral-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-neutral-600">Total Harga</span>
                  <span className="text-2xl font-bold text-primary-600">{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              {/* Purchase Button */}
              <button
                onClick={handlePurchase}
                disabled={purchasing || listing.stock === 0}
                className="w-full inline-flex items-center justify-center px-6 py-3.5 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:shadow-md"
                aria-label={purchasing ? 'Memproses pembelian...' : 'Beli sekarang'}
              >
                {purchasing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                    Memproses...
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-5 h-5 mr-2" aria-hidden="true" />
                    Beli Sekarang
                  </>
                )}
              </button>
            </div>
          )}

          {/* Own Listing Message */}
          {isOwnListing && (
            <div className="bg-primary-50 border border-primary-200 rounded-lg p-6">
              <p className="text-primary-900 font-medium">
                Ini adalah listing Anda. Anda tidak dapat membeli listing sendiri.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
