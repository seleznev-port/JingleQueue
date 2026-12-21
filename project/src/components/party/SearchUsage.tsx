import { useEffect, useState } from 'react';

export default function SearchUsage() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || !navigator.onLine) return;
      try {
        const response = await fetch('/.netlify/functions/usage', {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!controller.signal.aborted)
          setCount(
            response.ok && Number.isInteger(data.count) ? data.count : null
          );
      } catch {
        if (!controller.signal.aborted) setCount(null);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return (
    <details className="mx-auto mb-4 max-w-md text-center text-xs text-cream/70">
      <summary className="cursor-pointer text-gold-300">
        Запросы к поиску YouTube за день · {count ?? 'нет данных'}
      </summary>
      <p className="mt-2">
        Примерный расход JingleQueue с начала учёта за текущие сутки. Обычный
        лимит — 100. Сброс в полночь по Лос-Анджелесу. Каталог и ссылки поиск не
        расходуют.
      </p>
    </details>
  );
}
