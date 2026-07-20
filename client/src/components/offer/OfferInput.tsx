import { useState } from 'react';

interface Props {
  onSubmit: (price: number) => Promise<void>;
  onCancel: () => void;
}

export default function OfferInput({ onSubmit, onCancel }: Props) {
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (!price) return;
    setBusy(true);
    try {
      await onSubmit(parseFloat(price));
      setPrice('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
      <div className="flex-1">
        <label className="block text-xs text-gray-500 mb-1">Your offer price</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            className="w-full border border-gray-300 rounded pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          disabled={busy || !price}
          className="bg-blue-600 text-white rounded px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {busy ? 'Sending…' : 'Send offer'}
        </button>
        <button
          onClick={onCancel}
          className="text-gray-400 text-sm hover:text-gray-600 px-2"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}