const MAP = {
  live:      'bg-emerald-100 text-emerald-800',
  scheduled: 'bg-blue-100   text-blue-800',
  ended:     'bg-gray-100   text-gray-600',
  draft:     'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100    text-red-700',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${MAP[status] || MAP.draft}`}>
      {status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>}
      {status.toUpperCase()}
    </span>
  );
}
