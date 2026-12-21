interface LightSpec {
  left: number;
  color: string;
  glow: string;
  delay: number;
}

const LIGHTS: LightSpec[] = [
  { left: 4, color: '#e6bd57', glow: '232,189,87', delay: 0 },
  { left: 12, color: '#a83250', glow: '168,50,80', delay: 0.4 },
  { left: 20, color: '#3f8a5c', glow: '63,138,92', delay: 0.9 },
  { left: 28, color: '#e6bd57', glow: '232,189,87', delay: 1.3 },
  { left: 36, color: '#a83250', glow: '168,50,80', delay: 0.2 },
  { left: 44, color: '#3f8a5c', glow: '63,138,92', delay: 0.7 },
  { left: 52, color: '#e6bd57', glow: '232,189,87', delay: 1.1 },
  { left: 60, color: '#a83250', glow: '168,50,80', delay: 0.5 },
  { left: 68, color: '#3f8a5c', glow: '63,138,92', delay: 1.5 },
  { left: 76, color: '#e6bd57', glow: '232,189,87', delay: 0.8 },
  { left: 84, color: '#a83250', glow: '168,50,80', delay: 1.2 },
  { left: 92, color: '#3f8a5c', glow: '63,138,92', delay: 0.3 },
];

export default function ChristmasLights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20">
      <div className="relative h-[5px] w-full bg-black/30" />
      <svg
        className="absolute left-0 top-0 h-4 w-full"
        preserveAspectRatio="none"
        viewBox="0 0 100 10"
      >
        <path
          d="M0 0 Q 6.25 9 12.5 0 T 25 0 T 37.5 0 T 50 0 T 62.5 0 T 75 0 T 87.5 0 T 100 0"
          fill="none"
          stroke="rgba(0,0,0,0.45)"
          strokeWidth="0.8"
        />
      </svg>
      <div className="absolute inset-x-0 top-2 flex justify-between px-[3%]">
        {LIGHTS.map((l, i) => (
          <span
            key={i}
            className="block h-2.5 w-2.5 rounded-full animate-twinkle"
            style={{
              backgroundColor: l.color,
              boxShadow: `0 0 8px 2px rgba(${l.glow},0.75)`,
              animationDelay: `${l.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
