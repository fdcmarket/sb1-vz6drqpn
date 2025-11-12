import { Plus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  type?: 'marketplace' | 'seller';
  title?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: string;
  onCtaClick?: () => void;
}

export default function EmptyState({
  type = 'marketplace',
  title,
  description,
  ctaText,
  ctaLink,
  onCtaClick,
}: EmptyStateProps) {
  const defaultContent = {
    marketplace: {
      title: 'Belum Ada Listing',
      description: 'Saat ini belum ada ternak yang dijual. Jadilah yang pertama untuk menjual ternak berkualitas!',
      ctaText: 'Buat Listing Pertama Anda',
      ctaLink: '/seller/listings/create',
    },
    seller: {
      title: 'Belum Ada Listing',
      description: 'Anda belum memiliki listing apapun. Mulai jual ternak Anda sekarang!',
      ctaText: 'Buat Listing Baru',
      ctaLink: '/seller/listings/create',
    },
  };

  const content = {
    title: title || defaultContent[type].title,
    description: description || defaultContent[type].description,
    ctaText: ctaText || defaultContent[type].ctaText,
    ctaLink: ctaLink || defaultContent[type].ctaLink,
  };

  const ButtonContent = () => (
    <>
      <Plus className="w-5 h-5 mr-2" aria-hidden="true" />
      {content.ctaText}
    </>
  );

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      {/* Illustration */}
      <div className="mb-8 relative">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
          <ShoppingBag className="w-16 h-16 text-primary-600" aria-hidden="true" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-secondary-100 border-4 border-white"></div>
        <div className="absolute -bottom-2 -left-2 w-6 h-6 rounded-full bg-primary-300 border-4 border-white"></div>
      </div>

      {/* Content */}
      <div className="text-center max-w-md mb-8">
        <h3 className="text-2xl font-bold text-neutral-900 mb-3">
          {content.title}
        </h3>
        <p className="text-base text-neutral-600 leading-relaxed">
          {content.description}
        </p>
      </div>

      {/* CTA Button */}
      {onCtaClick ? (
        <button
          onClick={onCtaClick}
          className="inline-flex items-center justify-center px-6 py-3 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all duration-200 hover:shadow-md"
          aria-label={content.ctaText}
        >
          <ButtonContent />
        </button>
      ) : (
        <Link
          to={content.ctaLink}
          className="inline-flex items-center justify-center px-6 py-3 border border-transparent rounded-lg shadow-sm text-base font-semibold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all duration-200 hover:shadow-md"
          aria-label={content.ctaText}
        >
          <ButtonContent />
        </Link>
      )}

      {/* Secondary Action */}
      <div className="mt-6 text-center">
        <p className="text-sm text-neutral-500">
          Butuh bantuan?{' '}
          <a
            href="#"
            className="font-medium text-primary-600 hover:text-primary-700 focus:outline-none focus:underline transition-colors"
          >
            Pelajari cara menjual ternak
          </a>
        </p>
      </div>
    </div>
  );
}
