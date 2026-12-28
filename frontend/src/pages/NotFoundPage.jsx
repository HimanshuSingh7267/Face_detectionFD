import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col items-center justify-center p-6 text-center space-y-3">
      <h1 className="text-2xl font-bold text-[#06231A]">404 — Page Not Found</h1>
      <p className="text-[#4B635B] text-sm">
        The requested route does not exist.
      </p>
      <Link
        to="/"
        className="inline-block text-sm font-semibold text-[#047857] hover:text-[#064E3B] underline"
      >
        Return Home
      </Link>
    </div>
  );
}
