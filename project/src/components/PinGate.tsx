import { useState } from 'react';
import { Lock, Snowflake, Loader2 } from 'lucide-react';
import Snowfall from './Snowfall';
import ChristmasLights from './ChristmasLights';
import Logo from './Logo';
import { unlockHost } from '../lib/hostAuth';

interface PinGateProps {
  onSuccess: () => void;
}

export default function PinGate({ onSuccess }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    try {
      if (await unlockHost(pin)) {
        onSuccess();
      } else {
        setError('Wrong PIN. Please try again.');
        setPin('');
      }
    } catch {
      setError('Проверка PIN недоступна. Повторите через минуту.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <Snowfall count={30} />
      <ChristmasLights />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 pb-16">
        <div className="animate-fade-up mb-8">
          <Logo />
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-strong animate-fade-up w-full rounded-3xl p-8 text-center"
          style={{ animationDelay: '80ms' }}
        >
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold-400/15 ring-1 ring-gold-400/40">
            <Lock className="h-6 w-6 text-gold-400" />
          </span>
          <h1 className="font-display text-2xl font-bold text-cream">Host access</h1>
          <p className="mt-2 text-sm text-cream/60">
            Enter the host PIN to open the party screen.
          </p>

          <input
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 5));
              setError(null);
            }}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="•••••"
            aria-label="Host PIN"
            className="mx-auto mt-6 block w-40 rounded-2xl border border-white/15 bg-white/[0.07] px-4 py-3 text-center text-2xl tracking-[0.5em] text-cream placeholder:text-cream/30 outline-none transition focus:border-gold-400/60 focus:ring-2 focus:ring-gold-400/30"
          />

          {error && (
            <p className="mt-3 text-sm font-medium text-wine-500" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking || pin.length === 0}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-5 py-3 text-sm font-semibold text-forest-950 shadow-[0_0_20px_rgba(230,189,87,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking…
              </>
            ) : (
              <>
                <Snowflake className="h-4 w-4" />
                Unlock party screen
              </>
            )}
          </button>

          <p className="mt-4 text-[11px] text-cream/40">
            Guests don't need a PIN — the guest page stays open for everyone.
          </p>
        </form>
      </div>
    </div>
  );
}
