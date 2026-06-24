import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import BidPanel       from '../components/BidPanel';
import CountdownTimer from '../components/CountdownTimer';
import StatusBadge    from '../components/StatusBadge';
import { useSocket }  from '../hooks/useSocket';

const fmt = (n) => `₹${parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function InfoRow({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="font-semibold text-gray-800 mt-0.5 text-sm">{value}</p>
    </div>
  );
}

export default function AuctionDetail() {
  const { id }              = useParams();
  const [auction, setAuction] = useState(null);
  const [imgIdx, setImgIdx]   = useState(0);
  const socket              = useSocket();

  const load = useCallback(() => {
    api.get(`/auctions/${id}`).then(({ data }) => setAuction(data.auction));
  }, [id]);

  useEffect(() => {
    load();
    const s = socket.current;
    if (!s) return;

    s.emit('auction:join', id);

    s.on('bid:new', (data) => {
      if (data.auctionId !== id) return;
      toast.success(`${data.bidderName} bid ${fmt(data.amount)}`, { icon: '🔔', duration: 3000 });
      load();
    });

    s.on('auction:started', ({ auctionId }) => {
      if (auctionId === id) { toast.success('Auction is now LIVE!', { icon: '🟢' }); load(); }
    });

    s.on('auction:ended', ({ auctionId }) => {
      if (auctionId === id) { toast('Auction ended', { icon: '🏁' }); load(); }
    });

    return () => {
      s.emit('auction:leave', id);
      s.off('bid:new');
      s.off('auction:started');
      s.off('auction:ended');
    };
  }, [id, load]);

  if (!auction) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"/>
      </div>
    );
  }

  const images = auction.image_urls?.length ? auction.image_urls : [null];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-400 mb-6 flex items-center gap-1">
        <Link to="/" className="hover:text-emerald-600 transition-colors">Auctions</Link>
        <span>/</span>
        <span className="text-gray-600">{auction.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left col */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image gallery */}
          <div className="rounded-2xl overflow-hidden bg-gray-100 h-72 relative">
            {images[imgIdx] ? (
              <img src={images[imgIdx]} alt={auction.title} className="w-full h-full object-cover"/>
            ) : (
              <div className="flex items-center justify-center h-full text-7xl">🏍️</div>
            )}
            {images.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setImgIdx(i)}
                    className={`w-2 h-2 rounded-full transition-colors ${i === imgIdx ? 'bg-white' : 'bg-white/50'}`}
                  />
                ))}
              </div>
            )}
            <div className="absolute top-3 left-3">
              <StatusBadge status={auction.status}/>
            </div>
          </div>

          {/* Details */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 leading-tight">{auction.title}</h1>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <InfoRow label="Make"      value={auction.make}/>
              <InfoRow label="Model"     value={auction.model}/>
              <InfoRow label="Year"      value={auction.year}/>
              <InfoRow label="Mileage"   value={`${auction.mileage?.toLocaleString('en-IN')} km`}/>
              <InfoRow label="Condition" value={auction.condition}/>
              <InfoRow label="Bids"      value={auction.bid_count}/>
              <InfoRow label="Starting"  value={fmt(auction.starting_price)}/>
              {auction.reserve_price && (
                <InfoRow label="Reserve" value={fmt(auction.reserve_price)}/>
              )}
            </div>
            {auction.description && (
              <p className="text-gray-600 text-sm mt-5 leading-relaxed bg-gray-50 rounded-xl p-4">
                {auction.description}
              </p>
            )}
          </div>

          {/* Timing */}
          <div className="card p-4 flex flex-col sm:flex-row gap-4 text-sm">
            <div className="flex-1">
              <p className="text-xs text-gray-400 mb-1">Auction starts</p>
              <p className="font-medium text-gray-700">
                {new Date(auction.starts_at).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-400 mb-1">
                {auction.status === 'live' ? 'Ends in' : 'Auction ends'}
              </p>
              {auction.status === 'live' ? (
                <CountdownTimer endsAt={auction.ends_at} onEnd={load} className="text-base"/>
              ) : (
                <p className="font-medium text-gray-700">
                  {new Date(auction.ends_at).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right col — bid panel */}
        <div className="space-y-4 animate-slide-up">
          <BidPanel auction={auction} onBidPlaced={load}/>
        </div>
      </div>
    </div>
  );
}
