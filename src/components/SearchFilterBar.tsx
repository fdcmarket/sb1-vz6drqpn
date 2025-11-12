import { Search, Filter, X } from 'lucide-react';
import { SALE_TYPE_OPTIONS, SALE_TYPE_LABELS } from '../lib/types';

interface SearchFilterBarProps {
  searchQuery: string;
  saleTypeFilter: string;
  onSearchChange: (value: string) => void;
  onSaleTypeChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClearFilters?: () => void;
}

export default function SearchFilterBar({
  searchQuery,
  saleTypeFilter,
  onSearchChange,
  onSaleTypeChange,
  onSubmit,
  onClearFilters,
}: SearchFilterBarProps) {
  const hasActiveFilters = searchQuery || saleTypeFilter;

  return (
    <form onSubmit={onSubmit} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-4 md:p-6">
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1">
          <label htmlFor="search-input" className="sr-only">
            Cari listing
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-neutral-400" aria-hidden="true" />
            </div>
            <input
              id="search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari ternak, lokasi, atau kata kunci..."
              className="block w-full pl-10 pr-3 py-2.5 border border-neutral-300 rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
              aria-label="Cari listing berdasarkan kata kunci"
            />
          </div>
        </div>

        {/* Sale Type Filter */}
        <div className="w-full md:w-48">
          <label htmlFor="sale-type-filter" className="sr-only">
            Filter tipe penjualan
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-neutral-400" aria-hidden="true" />
            </div>
            <select
              id="sale-type-filter"
              value={saleTypeFilter}
              onChange={(e) => onSaleTypeChange(e.target.value)}
              className="block w-full pl-10 pr-8 py-2.5 border border-neutral-300 rounded-lg text-neutral-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors appearance-none cursor-pointer"
              aria-label="Filter berdasarkan tipe penjualan"
            >
              <option value="">Semua Tipe</option>
              {SALE_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SALE_TYPE_LABELS[option]}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
              <svg className="h-5 w-5 text-neutral-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        {/* Search Button */}
        <button
          type="submit"
          className="inline-flex items-center justify-center px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Cari listing"
        >
          <Search className="h-5 w-5 mr-2" aria-hidden="true" />
          Cari
        </button>

        {/* Clear Filters Button */}
        {hasActiveFilters && onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center justify-center px-4 py-2.5 border border-neutral-300 rounded-lg text-sm font-semibold text-neutral-700 bg-white hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-500 transition-colors"
            aria-label="Hapus semua filter"
          >
            <X className="h-5 w-5 mr-2" aria-hidden="true" />
            <span className="hidden sm:inline">Hapus Filter</span>
            <span className="sm:hidden">Hapus</span>
          </button>
        )}
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="mt-4 flex flex-wrap gap-2" role="status" aria-live="polite">
          <span className="text-sm text-neutral-600">Filter aktif:</span>
          {searchQuery && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
              Pencarian: {searchQuery}
            </span>
          )}
          {saleTypeFilter && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-secondary-100 text-secondary-800">
              Tipe: {SALE_TYPE_LABELS[saleTypeFilter]}
            </span>
          )}
        </div>
      )}
    </form>
  );
}
