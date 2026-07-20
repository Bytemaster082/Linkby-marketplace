import { useNavigate } from 'react-router-dom';
import type { ProductSummary } from '../../api/products/index.ts';
import StatusBadge from '../ui/StatusBadge.tsx';

interface Props {
  product: ProductSummary;
}

export default function ProductCard({ product }: Props) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(`/products/${product.id}`)}
      className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow text-left cursor-pointer w-full focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
    >
      <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center overflow-hidden">
        {product.firstImage ? (
          <img
            src={product.firstImage}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <svg
            className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21zM16.5 7.5a.75.75 0 110-1.5.75.75 0 010 1.5z"
            />
          </svg>
        )}
      </div>
      <div className="p-3 sm:p-4 space-y-1">
        <h3 className="font-medium text-sm text-gray-900 truncate">
          {product.name}
        </h3>
        <p className="text-blue-600 font-semibold text-sm sm:text-base">
          ${parseFloat(product.price).toFixed(2)}
        </p>
        <p className="text-xs text-gray-400 truncate">
          by {product.seller.name}
        </p>
        {(product.status === 'reserved' || product.status === 'sold') && (
          <div className="flex justify-end pt-1">
            <StatusBadge status={product.status} />
          </div>
        )}
      </div>
    </button>
  );
}