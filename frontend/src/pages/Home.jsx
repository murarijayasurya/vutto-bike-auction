import { useState, useEffect } from 'react';
import api from '../api/client';
import AuctionCard from '../components/AuctionCard';

const TABS = [
  { key: 'all',       label: 'All Auctions' },
  { key: 'live',      label: '🔴 Live' },
  { key: 'scheduled', label: '⏳ Upcoming' },
  { key: 'ended',     label: '🏁 Ended' },
];

function Skeleton() {
  return (
    <div className="card overflow-hidden animate-pulse">
      <div className="h-48 bg-gray-100"/>
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-100 rounded w-3/4"/>
        <div className="h-3 bg-gray-100 rounded w-1/2"/>
        <div className="h-6 bg-gray-100 rounded w-1/3 mt-4"/>
      </div>
    </div>
  );
}

export default function Home() {
  const [auctions, setAuctions] = useState([]);
  const [tab, setTab]           = useState('all');
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');

  useEffect(() => {
    setLoading(true);
    const params = tab !== 'all' ? { status: tab } : {};
    api.get('/auctions', { params })
      .then(({ data }) => setAuctions(data.auctions))
      .finally(() => setLoading(false));
  }, [tab]);

  const filtered = search
    ? auctions.filter((a) =>
        `${a.title} ${a.make} ${a.model}`.toLowerCase().includes(search.toLowerCase())
      )
    : auctions;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Live Motorcycle Auctions</h1>
        <p className="text-gray-500 mt-1">Bid on verified pre-owned motorcycles in real time</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 flex-1">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                tab === key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}>
              {label}
            </button>
          ))}
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search by make, model…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input sm:w-56"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => <Skeleton key={i}/>)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-6xl mb-4">🏍️</div>
          <p className="text-lg font-medium">No auctions found</p>
          <p className="text-sm mt-1">Try a different filter or check back later</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((a) => <AuctionCard key={a.id} auction={a}/>)}
        </div>
      )}

      {!loading && (
        <p className="text-xs text-gray-400 text-center mt-6">
          {filtered.length} auction{filtered.length !== 1 ? 's' : ''} shown
        </p>
      )}
    </div>
  );
}
