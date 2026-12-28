import { parseIsoDuration } from './duration';

export interface YandexResult {
  id: string;
  title: string;
  artist: string;
  durationSeconds: number | null;
  thumbnailUrl: string;
  url: string;
}

interface YandexResponse {
  items?: YandexResult[];
  error?: string;
}

export async function searchYandex(
  query: string,
  signal: AbortSignal
): Promise<YandexResult[]> {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(`/.netlify/functions/yandex?${params}`, { signal })
    .catch(() => {
      throw new Error('Нет ответа от поиска Яндекс Музыки. Проверьте соединение.');
    });

  if (response.status === 429) {
    throw new Error('Поиск Яндекс Музыки временно ограничен. Попробуйте позже.');
  }
  if (!response.ok) {
    throw new Error('Поиск Яндекс Музыки временно недоступен.');
  }

  const data: YandexResponse = await response.json();
  if (data.error) throw new Error(data.error);
  return (data.items ?? []).map((item) => ({
    ...item,
    durationSeconds: Number.isFinite(item.durationSeconds)
      ? item.durationSeconds
      : null,
  }));
}
