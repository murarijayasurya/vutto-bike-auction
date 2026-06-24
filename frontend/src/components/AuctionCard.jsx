import { Link } from 'react-router-dom';
import CountdownTimer from './CountdownTimer';
import StatusBadge    from './StatusBadge';

const fmt = (n) => `₹${parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function AuctionCard({ auction }) {
  return (
    <Link
      to={`/auctions/${auction.id}`}
      className="group card block overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 animate-fade-in">
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
        {auction.image_urls?.[0] ? (
          <img
            src={auction.image_urls[0]}
            alt={auction.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-5xl select-none">🏍️</div>
        )}
        <div className="absolute top-3 right-3">
          <StatusBadge status={auction.status} />
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 truncate leading-tight">{auction.title}</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          {auction.year} · {auction.make} {auction.model} · {auction.mileage?.toLocaleString('en-IN')} km
        </p>

        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-gray-400 font-medium">Current bid</p>
            <p className="text-xl font-bold text-gray-900">{fmt(auction.current_price)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-gray-400 font-medium mb-0.5">
              {auction.status === 'live' ? 'Ends in' : auction.status === 'scheduled' ? 'Starts' : 'Ended'}
            </p>
            {auction.status === 'live' ? (
              <CountdownTimer endsAt={auction.ends_at} />
            ) : (
              <span className="text-sm font-medium text-gray-600">
                {new Date(auction.status === 'scheduled' ? auction.starts_at : auction.ends_at)
                  .toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </span>
            )}
          </div>
        </div>

        <p className="text-[11px] text-gray-400 mt-2 border-t border-gray-50 pt-2">
          {auction.bid_count} bid{auction.bid_count !== 1 ? 's' : ''} · {auction.condition}
        </p>
      </div>
    </Link>
  );
}
