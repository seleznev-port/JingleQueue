export interface Song {
  id: string;
  title: string;
  artist: string;
  duration: string;
  durationSeconds?: number | null;
  isLive?: boolean;
  albumArt: string;
  addedBy: string;
  source?: 'youtube' | 'yandex';
  yandexId?: string;
  yandexUrl?: string;
  youtubeId?: string;
  youtubeUrl?: string;
}

export const CURRENT_SONG: Song = {
  id: 'now-1',
  title: 'Last Christmas',
  artist: 'Wham!',
  duration: '4:38',
  albumArt:
    'https://images.pexels.com/photos/306864/pexels-photo-306864.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  addedBy: 'Host',
};

export const QUEUE: Song[] = [
  {
    id: 'q-1',
    title: 'All I Want for Christmas Is You',
    artist: 'Mariah Carey',
    duration: '4:01',
    albumArt:
      'https://images.pexels.com/photos/1671876/pexels-photo-1671876.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Sarah',
  },
  {
    id: 'q-2',
    title: 'Jingle Bell Rock',
    artist: 'Bobby Helms',
    duration: '2:11',
    albumArt:
      'https://images.pexels.com/photos/912592/pexels-photo-912592.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Marcus',
  },
  {
    id: 'q-3',
    title: 'It\'s Beginning to Look a Lot Like Christmas',
    artist: 'Michael Bublé',
    duration: '3:24',
    albumArt:
      'https://images.pexels.com/photos/41065852/pexels-photo-41065852.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Elena',
  },
  {
    id: 'q-4',
    title: 'Rockin\' Around the Christmas Tree',
    artist: 'Brenda Lee',
    duration: '2:06',
    albumArt:
      'https://images.pexels.com/photos/3870618/pexels-photo-3870618.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Tom',
  },
  {
    id: 'q-5',
    title: 'Feliz Navidad',
    artist: 'José Feliciano',
    duration: '3:08',
    albumArt:
      'https://images.pexels.com/photos/27304240/pexels-photo-27304240.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Lucia',
  },
  {
    id: 'q-6',
    title: 'Wonderful Christmastime',
    artist: 'Paul McCartney',
    duration: '3:37',
    albumArt:
      'https://images.pexels.com/photos/5503815/pexels-photo-5503815.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'Ben',
  },
];

export const SEARCH_CATALOG: Song[] = [
  {
    id: 's-1',
    title: 'Underneath the Tree',
    artist: 'Kelly Clarkson',
    duration: '3:32',
    albumArt:
      'https://images.pexels.com/photos/4067188/pexels-photo-4067188.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-2',
    title: 'Santa Tell Me',
    artist: 'Ariana Grande',
    duration: '3:16',
    albumArt:
      'https://images.pexels.com/photos/6286851/pexels-photo-6286851.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-3',
    title: 'Fairytale of New York',
    artist: 'The Pogues',
    duration: '4:04',
    albumArt:
      'https://images.pexels.com/photos/1653079/pexels-photo-1653079.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-4',
    title: 'Do They Know It\'s Christmas?',
    artist: 'Band Aid',
    duration: '3:42',
    albumArt:
      'https://images.pexels.com/photos/41108682/pexels-photo-41108682.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-5',
    title: 'White Christmas',
    artist: 'Bing Crosby',
    duration: '3:01',
    albumArt:
      'https://images.pexels.com/photos/16141933/pexels-photo-16141933.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-6',
    title: 'The Christmas Song',
    artist: 'Nat King Cole',
    duration: '3:21',
    albumArt:
      'https://images.pexels.com/photos/225073/pexels-photo-225073.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-7',
    title: 'Merry Christmas Everyone',
    artist: 'Shakin\' Stevens',
    duration: '3:42',
    albumArt:
      'https://images.pexels.com/photos/35211635/pexels-photo-35211635.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-8',
    title: 'Step Into Christmas',
    artist: 'Elton John',
    duration: '3:31',
    albumArt:
      'https://images.pexels.com/photos/29463065/pexels-photo-29463065.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-9',
    title: 'Driving Home for Christmas',
    artist: 'Chris Rea',
    duration: '4:01',
    albumArt:
      'https://images.pexels.com/photos/41364783/pexels-photo-41364783.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-10',
    title: 'Santa Baby',
    artist: 'Eartha Kitt',
    duration: '3:24',
    albumArt:
      'https://images.pexels.com/photos/246885/pexels-photo-246885.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-11',
    title: 'Auld Lang Syne',
    artist: 'Mairi Campbell',
    duration: '4:12',
    albumArt:
      'https://images.pexels.com/photos/28709007/pexels-photo-28709007.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
  {
    id: 's-12',
    title: 'Christmas Time Is Here',
    artist: 'Vince Guaraldi Trio',
    duration: '4:07',
    albumArt:
      'https://images.pexels.com/photos/2480397/pexels-photo-2480397.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: '',
  },
];

export function searchSongs(query: string): Song[] {
  const q = query.trim().toLowerCase();

  if (!q) return [];

  return SEARCH_CATALOG.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.artist.toLowerCase().includes(q)
  );
}

export function looksLikeYoutubeUrl(value: string): boolean {
  return /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)/i.test(
    value.trim()
  );
}

export function songFromYoutubeUrl(url: string): Song | null {
  const match = url
    .trim()
    .match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/i);

  if (!match) return null;

  return {
    id: `yt-${match[1]}`,
    title: 'Your YouTube Song',
    artist: 'Added via link',
    duration: '3:45',
    albumArt:
      'https://images.pexels.com/photos/9851222/pexels-photo-9851222.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    addedBy: 'You',
    youtubeUrl: url.trim(),
  };
}