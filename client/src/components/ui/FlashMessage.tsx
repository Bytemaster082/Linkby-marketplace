import { useEffect } from 'react';

interface Props {
  message: string;
  type: 'success' | 'error';
  onDismiss: () => void;
}

export default function FlashMessage({ message, type, onDismiss }: Props) {
  useEffect(() => {
    if (type === 'success') {
      const timer = setTimeout(onDismiss, 4000);
      return () => clearTimeout(timer);
    }
  }, [type, onDismiss]);

  const styles =
    type === 'success'
      ? 'bg-green-50 border-green-200 text-green-700'
      : 'bg-red-50 border-red-200 text-red-700';

  return (
    <div className={`border rounded px-4 py-3 text-sm ${styles}`}>
      <div className="flex items-center justify-between gap-2">
        <span>{message}</span>
        <button
          onClick={onDismiss}
          className="text-current opacity-60 hover:opacity-100 shrink-0"
          aria-label="Dismiss"
        >
          &times;
        </button>
      </div>
    </div>
  );
}