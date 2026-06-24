import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="text-7xl mb-4 select-none">🏍️</div>
      <h1 className="text-4xl font-bold text-gray-900">404</h1>
      <p className="text-gray-500 mt-2 mb-6">This page doesn't exist or was moved.</p>
      <Link to="/" className="btn-primary px-6 py-2.5">Back to Auctions</Link>
    </div>
  );
}
