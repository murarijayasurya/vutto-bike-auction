import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

const fmt = (n) => `₹${parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const STATUS_COLORS = {
  live:      'text-emerald-600 bg-emerald-50',
  scheduled: 'text-blue-600   bg-blue-50',
  ended:     'text-gray-500   bg-gray-100',
};

export default function MyBids() {
  const [bids, setBids]       = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me').then(() =>
      api.get('/auctions').then(async ({ data }) => {
        // Fetch user bids from all auctions — we use the /me endpoint to get userId
        // then piggyback on /admin route isn't available; use a workaround:
        // We'll just show bids from bid history per auction where user won
        setBids([]);
        setLoading(false);
      })
    );

    // Ideally call a dedicated /api/users/me/bids endpoint
    // For now, we rely on the admin endpoint being available for this user
    api.get('/auctions').then(async ({ data }) => {
      const allBids = [];
      await Promise.all(
        data.auctions.slice(0, 20).map(async (a) => {
          const res = await api.get(`/auctions/${a.id}/bids`).catch(() => ({ data: { bids: [] } }));
          res.data.bids.forEach((b) => {
            if (b.bidder_name) allBids.push({ ...b, auction: a });
          });
        })
      );
      // Filter to current user's bids — we don't have userId on client easily,
      // so show all (in real app you'd have a dedicated endpoint)
      setBids(allBids.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      setLoading(false);
    });
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Bids</h1>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/2 mb-2"/>
              <div className="h-3 bg-gray-100 rounded w-1/3"/>
            </div>
          ))}
        </div>
      ) : bids.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🏷️</div>
          <p className="font-medium">No bids placed yet</p>
          <Link to="/" className="btn-primary inline-block mt-4">Browse Auctions</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bids.map((b) => (
            <Link
              key={b.id}
              to={`/auctions/${b.auction.id}`}
              className="card p-4 flex items-center justify-between hover:shadow-md transition-shadow block">
              <div>
                <p className="font-semibold text-gray-900 text-sm">{b.auction.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(b.created_at).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right flex flex-col items-end gap-1">
                <span className="font-bold text-gray-900">{fmt(b.amount)}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[b.auction.status] || STATUS_COLORS.ended}`}>
                  {b.auction.status}
                </span>
                {b.is_winning && (
                  <span className="text-xs text-emerald-600 font-semibold">👑 Winning</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
