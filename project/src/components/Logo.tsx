import { Music4 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/party" className="group inline-flex items-center gap-2.5">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-[0_0_18px_rgba(230,189,87,0.45)] transition-transform duration-300 group-hover:scale-105">
        <Music4 className="h-5 w-5 text-forest-950" strokeWidth={2.4} />
       </span>
      {!compact && (
        <span className="font-display text-2xl font-bold tracking-tight">
          <span className="gold-text">1 песня</span>
          <span className="text-cream"> — 1 шотик)</span>
        </span>
      )}
    </Link>
  );
}
