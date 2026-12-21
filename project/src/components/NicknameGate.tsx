import { useState } from 'react';
import { User, Loader2, Pencil } from 'lucide-react';

interface NicknameGateProps {
  onConfirmed: (nickname: string) => void;
}

export default function NicknameGate({ onConfirmed }: NicknameGateProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim().slice(0, 20);
    if (!trimmed) {
      setError('Введите никнейм, чтобы продолжить.');
      return;
    }
    setSubmitting(true);
    onConfirmed(trimmed);
  };

  return (
    <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 pb-16">
      <form
        onSubmit={handleSubmit}
        className="glass-strong animate-fade-up w-full rounded-3xl p-8 text-center"
      >
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold-400/15 ring-1 ring-gold-400/40">
          <User className="h-6 w-6 text-gold-400" />
        </span>
        <h1 className="font-display text-2xl font-bold text-cream">Как вас зовут?</h1>
        <p className="mt-2 text-sm text-cream/60">
          Так вас увидят в очереди, когда вы закажете песню.
        </p>

        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value.slice(0, 20));
            setError(null);
          }}
          placeholder="Ваш никнейм"
          maxLength={20}
          autoFocus
          aria-label="Никнейм"
          className="mx-auto mt-6 block w-full rounded-2xl border border-white/15 bg-white/[0.07] px-4 py-3 text-center text-lg text-cream placeholder:text-cream/30 outline-none transition focus:border-gold-400/60 focus:ring-2 focus:ring-gold-400/30"
        />
        <p className="mt-1.5 text-[11px] text-cream/40">{value.length}/20</p>

        {error && (
          <p className="mt-2 text-sm font-medium text-wine-500" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-5 py-3 text-sm font-semibold text-forest-950 shadow-[0_0_20px_rgba(230,189,87,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Секунду…
            </>
          ) : (
            <>
              <Pencil className="h-4 w-4" />
              Продолжить
            </>
          )}
        </button>
      </form>
    </div>
  );
}
