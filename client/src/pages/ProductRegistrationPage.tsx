import { useState, type FormEvent, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateProduct } from '../api/products/hooks.ts';
import AppHeader from '../components/layout/AppHeader.tsx';
import FlashMessage from '../components/ui/FlashMessage.tsx';

const MAX_IMAGES = 5;
const MAX_FILE_SIZE_MB = 5;

export default function ProductRegistrationPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createProduct = useCreateProduct();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [dismissedError, setDismissedError] = useState(false);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const total = images.length + files.length;

    if (total > MAX_IMAGES) {
      setError(`You can upload at most ${MAX_IMAGES} images.`);
      setDismissedError(false);
      return;
    }

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setError(`"${file.name}" is too large. Each image must be under ${MAX_FILE_SIZE_MB} MB.`);
        setDismissedError(false);
        return;
      }
    }

    setError('');
    setDismissedError(false);
    setImages((prev) => [...prev, ...files]);
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setDismissedError(false);

    if (!name.trim()) {
      setError('Please enter a product name.');
      setDismissedError(false);
      return;
    }
    if (!price || isNaN(Number(price)) || Number(price) <= 0) {
      setError('Please enter a valid price greater than 0.');
      setDismissedError(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('price', price);
      if (description.trim()) {
        formData.append('description', description.trim());
      }
      for (const img of images) {
        formData.append('images', img);
      }

      await createProduct.mutateAsync(formData);
      navigate('/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
      setDismissedError(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title="List a new item" showBack />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <form onSubmit={handleSubmit} className="bg-white shadow rounded-lg p-4 sm:p-6 space-y-5">
          {error && !dismissedError && (
            <FlashMessage
              message={error}
              type="error"
              onDismiss={() => setDismissedError(true)}
            />
          )}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Product name <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vintage Polaroid Camera"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
              Price ($) <span className="text-red-500">*</span>
            </label>
            <input
              id="price"
              type="number"
              step="0.01"
              min="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="45.00"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the condition, what's included, etc."
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product images (up to {MAX_IMAGES})
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={images.length >= MAX_IMAGES}
              className="border-2 border-dashed border-gray-300 rounded-lg p-4 w-full text-sm text-gray-400 hover:border-gray-400 hover:text-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {images.length >= MAX_IMAGES
                ? `Max ${MAX_IMAGES} images reached`
                : `Click to add images (${images.length}/${MAX_IMAGES})`}
            </button>

            {images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {images.map((file, i) => (
                  <div key={i} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${i + 1}`}
                      className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="order-2 sm:order-1 flex-1 border border-gray-300 text-gray-700 rounded py-2 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createProduct.isPending}
              className="order-1 sm:order-2 flex-1 bg-blue-600 text-white rounded py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {createProduct.isPending ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}