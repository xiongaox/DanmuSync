import { NextResponse } from 'next/server';
import { db } from '@/db';
import { offsets } from '@/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tmdbId = searchParams.get('tmdbId');
  
  if (!tmdbId) {
    return NextResponse.json({ error: 'Missing tmdbId' }, { status: 400 });
  }

  const results = await db.select().from(offsets).where(eq(offsets.tmdbId, parseInt(tmdbId, 10)));
  return NextResponse.json(results);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tmdbId, season, episode, offsetInSeconds } = body;
    
    if (!tmdbId || typeof offsetInSeconds !== 'number') {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const parsedTmdbId = parseInt(tmdbId, 10);
    const parsedSeason = season ? parseInt(season, 10) : null;
    const parsedEpisode = episode ? parseInt(episode, 10) : null;

    // 查找是否存在相同维度的记录（全局或特定单集）
    let existing;
    if (parsedSeason === null && parsedEpisode === null) {
      existing = await db.select().from(offsets)
        .where(and(eq(offsets.tmdbId, parsedTmdbId), isNull(offsets.season), isNull(offsets.episode)))
        .limit(1);
    } else {
      existing = await db.select().from(offsets)
        .where(and(eq(offsets.tmdbId, parsedTmdbId), eq(offsets.season, parsedSeason as number), eq(offsets.episode, parsedEpisode as number)))
        .limit(1);
    }

    if (existing.length > 0) {
      // 执行更新 (二次修改覆盖)
      await db.update(offsets)
        .set({ offsetInSeconds, createdAt: new Date() })
        .where(eq(offsets.id, existing[0].id));
    } else {
      // 执行新增
      await db.insert(offsets).values({
        tmdbId: parsedTmdbId,
        season: parsedSeason,
        episode: parsedEpisode,
        offsetInSeconds,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    await db.delete(offsets).where(eq(offsets.id, parseInt(id, 10)));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
