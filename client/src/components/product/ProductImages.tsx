import type { ProductImage } from '../../api/products/index.ts';

interface Props {
  images: ProductImage[];
}

export default function ProductImages({ images }: Props) {
  if (images.length === 0) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
      {images.map((img) => (
        <a
          key={img.id}
          href={img.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200 hover:opacity-90 transition-opacity"
        >
          <img
            src={img.imageUrl}
            alt={`Product image ${img.displayOrder + 1}`}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </a>
      ))}
    </div>
  );
}