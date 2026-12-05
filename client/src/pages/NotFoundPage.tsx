import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#060913] px-4 text-center">
      <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 font-mono text-xs text-cyan-300">
        404 — Route Not Found
      </span>
      <h1 className="mt-4 text-4xl font-extrabold text-white">Lost your route, not your state.</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The page you requested doesn&apos;t exist, but your StateSync workspace is safely preserved.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Workspace
      </Link>
    </div>
  );
}
