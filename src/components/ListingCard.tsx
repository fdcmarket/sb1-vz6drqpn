import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { Listing } from '../lib/types';
import { SALE_TYPE_LABELS } from '../lib/types';
import { formatCurrency } from '../lib/api/marketplace';

interface ListingCardProps {
  listing: Listing;
}

export default function ListingCard({ listing }: ListingCardProps) {
  const primaryImage = listing.images?.[0] || 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg';

  return (
    <Link
      to={`/marketplace/${listing.id}`}
      style={{
        display: 'block',
        backgroundColor: 'white',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
        overflow: 'hidden',
        textDecoration: 'none',
        transition: 'box-shadow 0.2s',
        height: '100%'
      }}
      onMouseOver={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)'}
      onMouseOut={(e) => e.currentTarget.style.boxShadow = 'none'}
    >
      {/* Image */}
      <div style={{
        position: 'relative',
        width: '100%',
        paddingBottom: '75%',
        backgroundColor: '#f3f4f6',
        overflow: 'hidden'
      }}>
        <img
          src={primaryImage}
          alt={listing.title}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
          loading="lazy"
        />

        {/* Badges */}
        <div style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          alignItems: 'flex-end'
        }}>
          {listing.sale_type.map((type) => (
            <span
              key={type}
              style={{
                display: 'inline-block',
                padding: '4px 12px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 600,
                backgroundColor: type === 'sell_now' ? '#3b82f6' : '#10b981',
                color: 'white'
              }}
            >
              {SALE_TYPE_LABELS[type]}
            </span>
          ))}
        </div>

        {/* Out of Stock */}
        {listing.stock === 0 && (
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{
              padding: '8px 16px',
              backgroundColor: '#ef4444',
              color: 'white',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 600
            }}>
              Stok Habis
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ padding: '16px' }}>
        {/* Title */}
        <h3 style={{
          fontSize: '16px',
          fontWeight: 600,
          color: '#111827',
          margin: '0 0 8px 0',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          minHeight: '48px'
        }}>
          {listing.title}
        </h3>

        {/* Livestock Info */}
        {listing.livestock && (
          <p style={{
            fontSize: '13px',
            color: '#6b7280',
            margin: '0 0 12px 0'
          }}>
            {listing.livestock.kode_ternak || listing.livestock.nama}
          </p>
        )}

        {/* Price */}
        <div style={{ marginBottom: '12px' }}>
          <p style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#3b82f6',
            margin: 0
          }}>
            {formatCurrency(listing.price_idr)}
          </p>
          {listing.stock > 0 && (
            <p style={{
              fontSize: '12px',
              color: '#6b7280',
              margin: '4px 0 0 0'
            }}>
              Stok: {listing.stock}
            </p>
          )}
        </div>

        {/* Location */}
        {listing.livestock?.lokasi_kandang && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            paddingTop: '12px',
            borderTop: '1px solid #f3f4f6'
          }}>
            <MapPin size={14} color="#9ca3af" />
            <span style={{
              fontSize: '12px',
              color: '#6b7280',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {listing.livestock.lokasi_kandang}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
