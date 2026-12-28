
import { Users, QrCode as QrIcon, ArrowRight, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../Logo';
import { lockHost } from '../../lib/hostAuth';

interface PartyHeaderProps {
  connectedCount: number;
  onLogout?: () => void;
  joinPath?: string;
}

export default function PartyHeader({ connectedCount, onLogout, joinPath = '/join' }: PartyHeaderProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    lockHost();
    onLogout?.();
    navigate('/join', { replace: true });
  };

  return (
    <header className="relative z-30">
      <div className="mx-auto flex max-w-[1800px] items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />

        <div className="flex items-center justify-end gap-3 sm:gap-4">
          <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm">
            <Users className="h-4 w-4 text-gold-400" />

            <span className="font-semibold text-gold-200">
              {connectedCount}
            </span>

            <span className="hidden text-cream/70 sm:inline">
              {connectedCount === 1 ? 'person' : 'people'} connected
            </span>
          </span>

          <Link
            to={joinPath}
            className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-4 py-2 text-sm font-semibold text-forest-950 shadow-[0_0_20px_rgba(230,189,87,0.35)] transition-all duration-300 hover:shadow-[0_0_28px_rgba(230,189,87,0.55)] hover:brightness-110 sm:px-5 sm:py-2.5"
          >
            <QrIcon className="h-4 w-4" />

            <span className="hidden sm:inline">
              Guest page
            </span>

            <span className="sm:hidden">Join</span>

            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>

          <button
            onClick={handleLogout}
            className="glass inline-flex h-10 w-10 items-center justify-center rounded-full text-cream/70 transition hover:bg-wine-700/50 hover:text-cream"
            aria-label="Log out of host screen"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
