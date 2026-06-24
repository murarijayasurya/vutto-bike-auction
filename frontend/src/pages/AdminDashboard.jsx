import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';

const fmt = (n) => `₹${parseFloat(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function StatCard({ label, value, icon, color = 'emerald' }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-700',
    blue:    'bg-blue-50   text-blue-700',
    purple:  'bg-purple-50 text-purple-700',
    amber:   'bg-amber-50  text-amber-700',
  };
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

const TABS = ['Overview', 'Create Auction', 'Users', 'Audit Logs'];

export default function AdminDashboard() {
  const [tab, setTab]         = useState('Overview');
  const [stats, setStats]     = useState(null);
  const [users, setUsers]     = useState([]);
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);

  // Create auction form state
  const [form, setForm] = useState({
    auction: {
      title: '', starting_price: '', reserve_price: '',
      min_bid_increment: '500', starts_at: '', ends_at: '',
    },
    motorcycle: {
      make: '', model: '', year: '', mileage: '',
      condition: 'Good', description: '',
      image_urls: '',
    },
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [dashRes, usersRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/users'),
        ]);
        setStats(dashRes.data.stats);
        setUsers(usersRes.data.users);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const loadLogs = async () => {
    const { data } = await api.get('/admin/audit-logs');
    setLogs(data.logs);
  };

  useEffect(() => {
    if (tab === 'Audit Logs') loadLogs();
  }, [tab]);

  const toggleUser = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle`);
      setUsers((u) => u.map((x) => x.id === userId ? { ...x, is_active: data.user.is_active } : x));
      toast.success(`User ${data.user.is_active ? 'activated' : 'deactivated'}`);
    } catch (_) {}
  };

  const setField = (section, key, val) =>
    setForm((f) => ({ ...f, [section]: { ...f[section], [key]: val } }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = {
        auction: {
          ...form.auction,
          starting_price:    parseFloat(form.auction.starting_price),
          reserve_price:     form.auction.reserve_price ? parseFloat(form.auction.reserve_price) : null,
          min_bid_increment: parseFloat(form.auction.min_bid_increment),
        },
        motorcycle: {
          ...form.motorcycle,
          year:       parseInt(form.motorcycle.year, 10),
          mileage:    parseInt(form.motorcycle.mileage, 10),
          image_urls: form.motorcycle.image_urls
            ? form.motorcycle.image_urls.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
        },
      };
      await api.post('/auctions', payload);
      toast.success('Auction created! 🎉');
      setForm({
        auction:    { title: '', starting_price: '', reserve_price: '', min_bid_increment: '500', starts_at: '', ends_at: '' },
        motorcycle: { make: '', model: '', year: '', mileage: '', condition: 'Good', description: '', image_urls: '' },
      });
      setTab('Overview');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"/>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Manage auctions, users, and platform activity</p>
        </div>
        <Link to="/" className="btn-secondary text-xs">← Back to auctions</Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
              tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === 'Overview' && stats && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Buyers"   value={stats.totalBuyers}                       icon="👤" color="blue"/>
            <StatCard label="Live Auctions"  value={stats.auctionsByStatus?.live   || 0}     icon="🔴" color="emerald"/>
            <StatCard label="Total Bids"     value={stats.totalBids}                         icon="🏷️" color="purple"/>
            <StatCard label="Total Revenue"  value={fmt(stats.totalRevenue || 0)}             icon="💰" color="amber"/>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Auctions by Status</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {['draft','scheduled','live','ended','cancelled'].map((s) => (
                <div key={s} className="text-center bg-gray-50 rounded-xl p-3">
                  <p className="text-2xl font-bold text-gray-900">{stats.auctionsByStatus?.[s] || 0}</p>
                  <p className="text-xs text-gray-400 capitalize mt-0.5">{s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Create Auction ── */}
      {tab === 'Create Auction' && (
        <form onSubmit={handleCreate} className="space-y-6 animate-fade-in">
          {/* Motorcycle */}
          <div className="card p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              🏍️ Motorcycle Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key:'make',    label:'Make',    type:'text',   placeholder:'Royal Enfield' },
                { key:'model',   label:'Model',   type:'text',   placeholder:'Classic 350' },
                { key:'year',    label:'Year',    type:'number', placeholder:'2021' },
                { key:'mileage', label:'Mileage (km)', type:'number', placeholder:'15000' },
              ].map(({ key, label, type, placeholder }) => (
                <div key={key}>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{label}</label>
                  <input
                    type={type} required placeholder={placeholder}
                    value={form.motorcycle[key]}
                    onChange={(e) => setField('motorcycle', key, e.target.value)}
                    className="input"/>
                </div>
              ))}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Condition</label>
                <select
                  value={form.motorcycle.condition}
                  onChange={(e) => setField('motorcycle', 'condition', e.target.value)}
                  className="input">
                  {['Like New','Excellent','Good','Fair','Poor'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Image URLs (comma-separated)</label>
                <input
                  type="text" placeholder="https://..."
                  value={form.motorcycle.image_urls}
                  onChange={(e) => setField('motorcycle', 'image_urls', e.target.value)}
                  className="input"/>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">Description</label>
                <textarea
                  rows={3} placeholder="Describe the motorcycle condition, history, etc."
                  value={form.motorcycle.description}
                  onChange={(e) => setField('motorcycle', 'description', e.target.value)}
                  className="input resize-none"/>
              </div>
            </div>
          </div>

          {/* Auction */}
          <div className="card p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              🏷️ Auction Settings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">Auction Title</label>
                <input
                  type="text" required placeholder="e.g. Royal Enfield Classic 350 — 2021 Single Owner"
                  value={form.auction.title}
                  onChange={(e) => setField('auction', 'title', e.target.value)}
                  className="input"/>
              </div>
              {[
                { key:'starting_price',    label:'Starting Price (₹)',    placeholder:'50000' },
                { key:'reserve_price',     label:'Reserve Price (₹)',     placeholder:'Optional' },
                { key:'min_bid_increment', label:'Min Bid Increment (₹)', placeholder:'500' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="text-sm font-medium text-gray-700 block mb-1">{label}</label>
                  <input
                    type="number" min="0" placeholder={placeholder}
                    required={key !== 'reserve_price'}
                    value={form.auction[key]}
                    onChange={(e) => setField('auction', key, e.target.value)}
                    className="input"/>
                </div>
              ))}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">Start Date & Time</label>
                <input
                  type="datetime-local" required
                  value={form.auction.starts_at}
                  onChange={(e) => setField('auction', 'starts_at', e.target.value)}
                  className="input"/>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1">End Date & Time</label>
                <input
                  type="datetime-local" required
                  value={form.auction.ends_at}
                  onChange={(e) => setField('auction', 'ends_at', e.target.value)}
                  className="input"/>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={creating} className="btn-primary px-8 py-2.5">
              {creating ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                  Creating…
                </span>
              ) : 'Create Auction'}
            </button>
            <button type="button" onClick={() => setTab('Overview')} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* ── Users ── */}
      {tab === 'Users' && (
        <div className="card overflow-hidden animate-fade-in">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Name','Email','Role','Status','Joined','Action'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'
                    }`}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
                    }`}>{u.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {new Date(u.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleUser(u.id)}
                        className={`text-xs font-medium px-3 py-1 rounded-lg transition-colors ${
                          u.is_active
                            ? 'text-red-600 hover:bg-red-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}>
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Audit Logs ── */}
      {tab === 'Audit Logs' && (
        <div className="card overflow-hidden animate-fade-in">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">Last 200 events</p>
            <button onClick={loadLogs} className="btn-secondary text-xs py-1">Refresh</button>
          </div>
          <div className="overflow-y-auto max-h-[500px]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  {['Time','User','Action','Entity','Details'].map((h) => (
                    <th key={h} className="text-left px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-400 text-xs whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString('en-IN', {
                        month:'short', day:'numeric',
                        hour:'2-digit', minute:'2-digit',
                      })}
                    </td>
                    <td className="px-4 py-2 text-gray-600">{l.user_name || '—'}</td>
                    <td className="px-4 py-2">
                      <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-400 text-xs">{l.entity_type || '—'}</td>
                    <td className="px-4 py-2 text-gray-400 text-xs font-mono">
                      {Object.keys(l.metadata || {}).length > 0
                        ? JSON.stringify(l.metadata).slice(0, 60)
                        : '—'}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-400">No logs yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
