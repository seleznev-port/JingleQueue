import { useMemo, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

import type { RemoteStatus } from '../../hooks/useRemoteControl';

type Props = {
  session: string | null;
  status: RemoteStatus;
  phoneConnected: boolean;
  onStart: () => void;
  onStop: () => void;
};

function publicKey(value: string) {
  if (value.startsWith('sb_publishable_')) {
    return true;
  }

  try {
    const payload = value.split('.')[1];

    if (!payload) return false;

    return JSON.parse(
      atob(
        payload
          .replace(/-/g, '+')
          .replace(/_/g, '/')
      )
    ).role === 'anon';
  } catch {
    return false;
  }
}

export default function RemotePairing({
  session,
  status,
  phoneConnected,
  onStart,
  onStop,
}: Props) {
  const [open, setOpen] = useState(false);

  const [site, setSite] = useState('');
  const [external, setExternal] = useState(false);

  const [copied, setCopied] = useState(false);

  const link = useMemo(() => {
    if (!session) return '';
    if (!external) {
      return new URL('/remote/#session=' + session, window.location.origin).href;
    }

    try {
      const url = new URL(site.trim());

      const db = import.meta.env.VITE_SUPABASE_URL as string;

      const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

      if (
        url.protocol !== 'https:' ||
        url.username ||
        url.password ||
        !key ||
        !publicKey(key)
      ) {
        return '';
      }

      const dbUrl = new URL(db);

      if (dbUrl.protocol !== 'https:') return '';

      url.hash = new URLSearchParams({
        session,
        db: dbUrl.origin,
        key,
      }).toString();

      return url.href;
    } catch {
      return '';
    }
  }, [session, site, external]);

  const label = phoneConnected
    ? 'Телефон подключён'
    : status === 'ready'
      ? 'Ожидаем телефон'
      : status === 'connecting'
        ? 'Подключение…'
        : status === 'offline'
          ? 'Realtime недоступен'
          : 'Пульт выключен';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-gold-200 hover:bg-white/10"
      >
        <Smartphone className="h-4 w-4" />

        Пульт

        {phoneConnected && (
          <span className="h-2 w-2 rounded-full bg-green-500" />
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Подключение пульта"
        >
          <section className="glass-strong max-h-[92dvh] overflow-y-auto w-full max-w-sm rounded-3xl bg-forest-950 p-6 text-cream">

            <div className="flex items-center justify-between">

              <h2 className="font-display text-xl font-bold">
                Мобильный пульт
              </h2>

              <button
                type="button"
                aria-label="Закрыть"
                onClick={() => setOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            <p className="my-3 text-sm text-cream/70">
              {label}
            </p>

            <p className="text-sm text-cream/80">
              {session
                ? 'Сканируй код своим телефоном. Для первого запуска музыки может понадобиться нажать Play на компьютере.'
                : 'Включи пульт, чтобы получить личный QR-код для телефона.'}
            </p>
            <label className="mt-3 flex items-center gap-2 text-xs text-cream/70">
              <input
                type="checkbox"
                checked={external}
                onChange={(e) => {
                  setExternal(e.target.checked);
                  setCopied(false);
                }}
              />
              Использовать внешний пульт
            </label>
            {external && (
              <input
                type="url"
                aria-label="Адрес доверенного внешнего пульта"
                value={site}
                placeholder="https://ваш-пульт.netlify.app/"
                onChange={(e) => {
                  setSite(e.target.value);
                  setCopied(false);
                }}
                className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm"
              />
            )}

            {link && status === 'ready' && (

              <div className="mt-4 flex flex-col items-center gap-3">

                <div className="rounded-xl bg-cream p-2">

                  <QRCodeSVG
                    value={link}
                    size={220}
                    className="h-auto max-w-full"
                    level="M"
                    marginSize={3}
                    bgColor="#f5efe2"
                    fgColor="#04120b"
                  />

                </div>

                <button
                  type="button"
                  className="text-sm text-gold-300 underline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);

                      setCopied(true);
                    } catch {
                      setCopied(false);
                    }
                  }}
                >
                  {copied
                    ? 'Скопировано'
                    : 'Копировать ссылку пульта'}
                </button>

                <input
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                  aria-label="Ссылка пульта"
                  className="w-full rounded-lg bg-white/5 px-2 py-1 text-xs"
                />

                <p className="text-center text-xs text-cream/60">
                  Не показывай этот код гостям.
                  Любой, кому передана эта ссылка,
                  сможет управлять музыкой.
                </p>

              </div>

            )}

            {session && !link && (
              <p className="mt-3 text-xs text-wine-500">
                Укажи HTTPS-адрес пульта и используй
                только публичный ключ Supabase.
              </p>
            )}

            <div className="mt-4 flex gap-2">

              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  onStart();
                }}
                className="flex-1 rounded-full bg-gold-400 px-3 py-2 font-semibold text-forest-950"
              >
                {session ? 'Новый код' : 'Включить пульт'}
              </button>

              {session && (
                <button
                  type="button"
                  onClick={() => {
                    onStop();
                    setCopied(false);
                  }}
                  className="rounded-full border border-white/15 px-3 py-2 text-sm"
                >
                  Отключить
                </button>
              )}

            </div>

          </section>
        </div>
      )}
    </>
  );
}