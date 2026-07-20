interface Props {
  text?: string;
}

export default function LoadingSpinner({ text = 'Loading…' }: Props) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-2">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-400">{text}</p>
      </div>
    </div>
  );
}