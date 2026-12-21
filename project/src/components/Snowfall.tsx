import { useMemo } from 'react';

interface SnowflakeSpec {
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

function makeFlakes(count: number): SnowflakeSpec[] {
  return Array.from({ length: count }, (_, i) => ({
    left: `${(i * 97) % 100}%`,
    size: 3 + ((i * 7) % 5),
    duration: 9 + ((i * 13) % 10),
    delay: -((i * 17) % 18),
    opacity: 0.4 + ((i * 11) % 6) / 10,
  }));
}

export default function Snowfall({ count = 40 }: { count?: number }) {
  const flakes = useMemo(() => makeFlakes(count), [count]);
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-full bg-white animate-snow-fall"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            filter: 'blur(0.5px)',
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
