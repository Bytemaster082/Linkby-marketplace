import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useProduct,
  usePurchaseProduct,
} from '../api/products/hooks.ts';
import {
  useCreateOffer,
  useCounterOffer,
  useAcceptOffer,
} from '../api/offers/hooks.ts';
import { useAuth } from '../context/AuthContext.tsx';
import AppHeader from '../components/layout/AppHeader.tsx';
import StatusBadge from '../components/ui/StatusBadge.tsx';
import ProductImages from '../components/product/ProductImages.tsx';
import OfferInput from '../components/offer/OfferInput.tsx';
import OfferItem from '../components/offer/OfferItem.tsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.tsx';
import FlashMessage from '../components/ui/FlashMessage.tsx';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, error } = useProduct(id);
  const purchaseMutation = usePurchaseProduct();
  const createOfferMutation = useCreateOffer();
  const counterOfferMutation = useCounterOffer();
  const acceptOfferMutation = useAcceptOffer();
  const [showOfferInput, setShowOfferInput] = useState(false);
  const [flashMsg, setFlashMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const product = data?.product ?? null;
  const isSeller = user && product?.seller.id === user.id;
  const isReservedForMe = product?.reservedForUserId === user?.id;
  const myOffers = product?.offers.filter((o) => o.buyerId === user?.id) ?? [];

  function canPurchase(): boolean {
    if (!product || !user || isSeller) return false;
    if (product.status === 'sold') return false;

    if (product.status === 'available') {
      if (myOffers.length === 0) return true;
      return myOffers.some((o) => o.offeredBy === 'buyer' && o.status === 'accepted');
    }

    if (product.status === 'reserved') return isReservedForMe;
    return false;
  }

  function canMakeInitialOffer(): boolean {
    if (!product || !user || isSeller) return false;
    if (product.status !== 'available') return false;
    return myOffers.length === 0;
  }

  async function handlePurchase() {
    if (!id) return;
    try {
      const result = await purchaseMutation.mutateAsync(id);
      setFlashMsg({ text: result.message, type: 'success' });
      setTimeout(() => navigate('/products'), 1500);
    } catch (err) {
      setFlashMsg({
        text: err instanceof Error ? err.message : 'Purchase failed',
        type: 'error',
      });
    }
  }

  async function handleInitialOffer(price: number) {
    if (!id) return;
    try {
      await createOfferMutation.mutateAsync({ productId: id, price });
      setFlashMsg({ text: 'Offer submitted!', type: 'success' });
      setShowOfferInput(false);
    } catch (err) {
      setFlashMsg({
        text: err instanceof Error ? err.message : 'Failed to submit offer',
        type: 'error',
      });
    }
  }

  async function handleCounter(offerId: string, price: number) {
    if (!id) return;
    try {
      await counterOfferMutation.mutateAsync({ productId: id, offerId, price });
      setFlashMsg({ text: 'Counter-offer submitted!', type: 'success' });
    } catch (err) {
      setFlashMsg({
        text: err instanceof Error ? err.message : 'Failed to counter',
        type: 'error',
      });
    }
  }

  async function handleAccept(offerId: string) {
    if (!id) return;
    try {
      const result = await acceptOfferMutation.mutateAsync({ productId: id, offerId });
      setFlashMsg({ text: result.message, type: 'success' });
    } catch (err) {
      setFlashMsg({
        text: err instanceof Error ? err.message : 'Failed to accept offer',
        type: 'error',
      });
    }
  }

  if (isLoading) return <LoadingSpinner text="Loading product…" />;

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center px-4">
          <p className="text-gray-500 mb-4">
            {error instanceof Error ? error.message : 'Product not found'}
          </p>
          <button
            onClick={() => navigate('/products')}
            className="text-blue-600 text-sm hover:underline"
          >
            Back to products
          </button>
        </div>
      </div>
    );
  }

  const isPending =
    purchaseMutation.isPending ||
    createOfferMutation.isPending ||
    counterOfferMutation.isPending ||
    acceptOfferMutation.isPending;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title={product.name} showBack />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {flashMsg && (
          <FlashMessage
            message={flashMsg.text}
            type={flashMsg.type}
            onDismiss={() => setFlashMsg(null)}
          />
        )}
        <section className="bg-white shadow rounded-lg p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={product.status} />
            <span className="text-sm text-gray-400">by {product.seller.name}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{product.name}</h2>

          <p className="text-xl sm:text-2xl text-blue-600 font-bold">
            ${parseFloat(product.price).toFixed(2)}
          </p>

          {product.description && (
            <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-wrap">
              {product.description}
            </p>
          )}

          <ProductImages images={product.images} />

          {canPurchase() && (
            <button
              onClick={handlePurchase}
              disabled={isPending}
              className="w-full bg-blue-600 text-white rounded py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {purchaseMutation.isPending ? 'Processing…' : 'Purchase'}
            </button>
          )}

          {canMakeInitialOffer() && !showOfferInput && (
            <button
              onClick={() => setShowOfferInput(true)}
              disabled={isPending}
              className="w-full border border-blue-300 text-blue-600 rounded py-2.5 text-sm font-medium hover:bg-blue-50 disabled:opacity-50 transition-colors"
            >
              Make a counter-offer
            </button>
          )}

          {showOfferInput && (
            <OfferInput
              onSubmit={handleInitialOffer}
              onCancel={() => setShowOfferInput(false)}
            />
          )}
        </section>

        {product.offers.length > 0 && (
          <section className="bg-white shadow rounded-lg p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Negotiation history
              <span className="text-sm font-normal text-gray-400 ml-2">
                ({product.offers.length} offer{product.offers.length !== 1 ? 's' : ''})
              </span>
            </h3>

            <div className="space-y-3">
              {product.offers.map((offer) => (
                <OfferItem
                  key={offer.id}
                  offer={offer}
                  product={product}
                  currentUserId={user!.id}
                  onCounter={handleCounter}
                  onAccept={handleAccept}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}