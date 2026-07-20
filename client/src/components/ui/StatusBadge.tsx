import type { ProductSummary } from '../../api/products/index.ts';

type Status = ProductSummary['status'];

const styles: Record<Status, string> = {
  available: 'bg-green-100 text-green-800',
  reserved: 'bg-yellow-100 text-yellow-800',
  sold: 'bg-gray-100 text-gray-500',
};

interface Props {
  status: Status;
}

export default function StatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full ${styles[status] ?? ''}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}