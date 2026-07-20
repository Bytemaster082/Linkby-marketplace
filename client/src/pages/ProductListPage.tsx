import { useNavigate } from 'react-router-dom';
import { useProducts } from '../api/products/hooks.ts';
import { useAuth } from '../context/AuthContext.tsx';
import AppHeader from '../components/layout/AppHeader.tsx';
import ProductCard from '../components/product/ProductCard.tsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.tsx';
import FlashMessage from '../components/ui/FlashMessage.tsx';
import { useState } from 'react';

export default function ProductListPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, error } = useProducts();
  const [dismissedError, setDismissedError] = useState(false);

  const products = data?.products ?? [];

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {error && !dismissedError && (
          <div className="mb-6">
            <FlashMessage
              message={error instanceof Error ? error.message : 'Failed to load products'}
              type="error"
              onDismiss={() => setDismissedError(true)}
            />
          </div>
        )}

        {isLoading && <LoadingSpinner text="Loading products…" />}

        {!isLoading && !error && products.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No products yet.</p>
            <button
              onClick={() => navigate('/products/new')}
              className="mt-3 text-blue-600 text-sm hover:underline"
            >
              Be the first to sell something!
            </button>
          </div>
        )}

        {products.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}