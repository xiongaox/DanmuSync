const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export async function searchKdrama(query: string) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) throw new Error('TMDB_API_KEY is not set');

  const res = await fetch(
    `${TMDB_BASE_URL}/search/tv?query=${encodeURIComponent(query)}&language=zh-CN`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        accept: 'application/json'
      },
      next: { revalidate: 3600 }
    }
  );
  if (!res.ok) throw new Error('Failed to fetch from TMDB');
  return res.json();
}

export async function getKdramaDetails(id: string) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) throw new Error('TMDB_API_KEY is not set');

  const res = await fetch(
    `${TMDB_BASE_URL}/tv/${id}?language=zh-CN`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        accept: 'application/json'
      },
      next: { revalidate: 3600 }
    }
  );
  if (!res.ok) throw new Error('Failed to fetch from TMDB');
  return res.json();
}

export async function getSeasonDetails(tvId: string, seasonNumber: number) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) throw new Error('TMDB_API_KEY is not set');

  const res = await fetch(
    `${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}?language=zh-CN`,
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        accept: 'application/json'
      },
      next: { revalidate: 3600 }
    }
  );
  if (!res.ok) throw new Error('Failed to fetch season from TMDB');
  return res.json();
}
