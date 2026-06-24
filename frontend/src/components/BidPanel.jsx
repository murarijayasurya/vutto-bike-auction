import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuth } from '../hooks/useAuth';

const fmt = (n) => `₹${parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function BidPanel({ auction, onBidPlaced }) {
  const { user } = useAuth();
  const [amount, setAmount]   = useState('');
  const [loading, setLoading] = useState(false);
  const [bids, setBids]       = useState([]);
  const [loadingBids, setLoadingBids] = useState(true);

  const minBid = parseFloat(auction.current_price) + parseFloat(auction.min_bid_increment);

  const loadBids = useCallback(() => {
    api.get(`/auctions/${auction.id}/bids`)
      .then(({ data }) => setBids(data.bids))
      .finally(() => setLoadingBids(false));
  }, [auction.id]);

  useEffect(() => { loadBids(); }, [loadBids, auction.current_price]);

  const handleBid = async () => {
    const val = parseFloat(amount);
    if (isNaN(val) || val < minBid) {
      return toast.error(`Minimum bid is ${fmt(minBid)}`);
    }
    setLoading(true);
    try {
      await api.post(`/auctions/${auction.id}/bids`, { amount: val });
      toast.success(`Bid of ${fmt(val)} placed! 🎉`);
      setAmount('');
      loadBids();
      onBidPlaced?.();
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => { if (e.key === 'Enter') handleBid(); };

  /* ── Not live ── */
  if (auction.status !== 'live') {
    return (
      <div className="card p-5 text-center">
        <div className="text-3xl mb-2">{auction.status === 'ended' ? '🏁' : '⏳'}</div>
        <p className="text-gray-500 text-sm font-medium">
          {auction.status === 'ended' ? 'Auction has ended' : 'Bidding not open yet'}
        </p>
        {auction.winner_id && (
          <p className="text-emerald-600 text-sm mt-1 font-semibold">
            Final price: {fmt(auction.current_price)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="card p-5 space-y-5">
      {/* Price */}
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Current bid</p>
        <p className="text-3xl font-bold text-gray-900 mt-0.5">{fmt(auction.current_price)}</p>
        <p className="text-xs text-gray-400 mt-1">
          Min increment: {fmt(auction.min_bid_increment)} · Next min: {fmt(minBid)}
        </p>
      </div>

      {/* Bid input */}
      {user ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">₹</span>
              <input
                type="number"
                value={amount}
                min={minBid}
                step={parseFloat(auction.min_bid_increment)}
                onChange={(e) => setAmount(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={minBid.toLocaleString('en-IN')}
                className="input pl-7"
              />
            </div>
            <button
              onClick={handleBid}
              disabled={loading}
              className="btn-primary whitespace-nowrap">
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                  Placing...
                </span>
              ) : 'Place Bid'}
            </button>
          </div>
          <p className="text-xs text-gray-400">
            Quick bids:{' '}
            {[minBid, minBid + parseFloat(auction.min_bid_increment), minBid + parseFloat(auction.min_bid_increment) * 2].map((v) => (
              <button
                key={v}
                onClick={() => setAmount(v.toString())}
                className="text-emerald-600 hover:underline mr-2">
                {fmt(v)}
              </button>
            ))}
          </p>
        </div>
      ) : (
        <Link to="/login" className="btn-primary block text-center">
          Login to Bid
        </Link>
      )}

      {/* Bid history */}
      <div>
        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
          Bid history ({bids.length})
        </p>
        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
          {loadingBids && <div className="h-8 bg-gray-100 animate-pulse rounded"/>}
          {!loadingBids && bids.length === 0 && (
            <p className="text-xs text-gray-400 py-2 text-center">No bids yet — be the first!</p>
          )}
          {bids.map((b) => (
            <div
              key={b.id}
              className={`flex justify-between items-center text-xs py-1.5 px-2.5 rounded-lg ${
                b.is_winning
                  ? 'bg-emerald-50 border border-emerald-100'
                  : 'bg-gray-50'
              }`}>
              <span className={`font-medium ${b.is_winning ? 'text-emerald-800' : 'text-gray-700'}`}>
                {b.is_winning && '👑 '}{b.bidder_name}
              </span>
              <div className="text-right">
                <span className={`font-bold ${b.is_winning ? 'text-emerald-700' : 'text-gray-600'}`}>
                  {fmt(b.amount)}
                </span>
                <p className="text-gray-400 text-[10px]">
                  {new Date(b.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
