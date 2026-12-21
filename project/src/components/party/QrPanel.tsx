import { QRCodeSVG } from 'qrcode.react';
import { QrCode as QrIcon } from 'lucide-react';

const JOIN_URL = 'https://jinglequeue-christma-ionf.bolt.host/join';

export default function QrPanel() {
  return (
    <section
      className="glass animate-fade-up relative overflow-hidden rounded-3xl p-6 text-center"
      style={{ animationDelay: '240ms' }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(400px 200px at 50% 0%, rgba(230,189,87,0.14), transparent 70%)',
        }}
      />
      <div className="relative flex flex-col items-center gap-4">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-gold-400/15 ring-1 ring-gold-400/40">
          <QrIcon className="h-5 w-5 text-gold-400" />
        </span>
        <h3 className="font-display text-xl font-semibold text-cream">Join the queue</h3>
        <div className="rounded-2xl bg-cream p-3 shadow-[0_0_28px_rgba(230,189,87,0.3)]">
          <QRCodeSVG
            value={JOIN_URL}
            size={190}
            level="H"
            marginSize={4}
            bgColor="#f5efe2"
            fgColor="#04120b"
            title="Scan to open the JingleQueue guest page"
          />
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-gold-300">
          Scan to add your song
        </p>
        <p className="max-w-[240px] text-xs leading-relaxed text-cream/60">
          Point your phone camera at the code to open the guest page and add your favorite
          holiday hit to the party queue.
        </p>
      </div>
    </section>
  );
}
