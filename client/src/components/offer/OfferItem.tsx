import { useState } from 'react';
import type { CounterOffer } from '../../api/offers/index.ts';
import type { ProductDetail } from '../../api/products/index.ts';

interface Props {
  offer: CounterOffer;
  product: ProductDetail;
  currentUserId: string;
  onCounter: (offerId: string, price: number) => Promise<void>;
  onAccept: (offerId: string) => Promise<void>;
}

export default function OfferItem({ offer, product, currentUserId, onCounter, onAccept }: Props) {
  const [showInput, setShowInput] = useState(false);
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);

  const isSeller = product.seller.id === currentUserId;

  function canCounter(): boolean {
    if (product.status !== 'available') return false;
    if (isSeller && offer.offeredBy === 'buyer' && offer.status === 'pending') return true;
    if (!isSeller && offer.buyerId === currentUserId && offer.offeredBy === 'seller' && offer.status === 'pending') return true;
    return false;
  }

  function canAccept(): boolean {
    if (product.status !== 'available') return false;
    if (isSeller && offer.offeredBy === 'buyer' && offer.status === 'pending') return true;
    if (!isSeller && offer.buyerId === currentUserId && offer.offeredBy === 'seller' && offer.status === 'pending') return true;
    return false;
  }

  async function handleCounter() {
    if (!price) return;
    setBusy(true);
    try {
      await onCounter(offer.id, parseFloat(price));
      setShowInput(false);
      setPrice('');
    } finally {
      setBusy(false);
    }
  }

  async function handleAccept() {
    setBusy(true);
    try {
      await onAccept(offer.id);
    } finally {
      setBusy(false);
    }
  }

  const statusLabel =
    offer.status === 'pending'
      ? '⏳ Awaiting response'
      : offer.status === 'accepted'
      ? '✅ Accepted'
      : '↩️ Countered';

  const borderColor =
    offer.status === 'accepted'
      ? 'border-green-300 bg-green-50'
      : offer.status === 'countered'
      ? 'border-gray-200 bg-gray-50'
      : 'border-gray-200';

  return (
    <div className={`border rounded-lg p-3 sm:p-4 ${borderColor}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs text-gray-400">
            {new Date(offer.createdAt).toLocaleString()}
          </p>
          <p className="text-sm font-medium">
            {offer.offeredBy === 'buyer' ? offer.buyerName : product.seller.name}
            <span className="text-gray-400 font-normal">
              {' '}({offer.offeredBy === 'buyer' ? 'buyer' : 'seller'})
            </span>
          </p>
          <p className="text-lg font-semibold text-gray-900">
            ${parseFloat(offer.price).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 capitalize">{statusLabel}</p>
        </div>
        <div className="flex flex-row sm:flex-col gap-1.5 shrink-0">
          {canCounter() && !showInput && (
            <button
              onClick={() => setShowInput(true)}
              className="border border-blue-300 text-blue-600 rounded px-3 py-1.5 text-xs font-medium hover:bg-blue-50 transition-colors"
            >
              Counter
            </button>
          )}

          {canCounter() && showInput && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-500">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price"
                  className="w-24 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  autoFocus
                />
              </div>
              <div className="flex gap-1">
                <button
                  onClick={handleCounter}
                  disabled={busy || !price}
                  className="bg-blue-600 text-white rounded px-2 py-1 text-xs font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy ? '…' : 'Send'}
                </button>
                <button
                  onClick={() => {
                    setShowInput(false);
                    setPrice('');
                  }}
                  className="text-gray-400 text-xs hover:text-gray-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {canAccept() && (
            <button
              onClick={handleAccept}
              disabled={busy}
              className="bg-green-600 text-white rounded px-3 py-1.5 text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              {busy ? '…' : 'Accept'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}