import { getKdramaDetails, getSeasonDetails } from "@/lib/tmdb";
import { TimecodeCalculator } from "@/components/TimecodeCalculator";
import { ConfigLibrary } from "@/components/ConfigLibrary";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";
import { offsets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function DramaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drama = await getKdramaDetails(id);
  
  const savedOffsets = await db.select().from(offsets).where(eq(offsets.tmdbId, parseInt(id, 10)));
  const globalOffsets = savedOffsets.filter(o => o.season === null && o.episode === null);
  const episodeOffsets = savedOffsets.filter(o => o.season !== null && o.episode !== null);

  // 获取所有季的剧集列表
  const seasons = drama.seasons?.filter((s: any) => s.season_number > 0) || [];
  const allEpisodes: { season: number; episode: number; name: string; key: string }[] = [];
  
  for (const s of seasons) {
    try {
      const seasonData = await getSeasonDetails(id, s.season_number);
      if (seasonData.episodes) {
        for (const ep of seasonData.episodes) {
          allEpisodes.push({
            season: s.season_number,
            episode: ep.episode_number,
            name: ep.name || `第 ${ep.episode_number} 集`,
            key: `S${String(s.season_number).padStart(2, '0')}E${String(ep.episode_number).padStart(2, '0')}`,
          });
        }
      }
    } catch { /* 季数据获取失败时静默跳过 */ }
  }

  const posterUrl = drama.poster_path ? `https://image.tmdb.org/t/p/w500${drama.poster_path}` : null;
  const backdropUrl = drama.backdrop_path ? `https://image.tmdb.org/t/p/original${drama.backdrop_path}` : posterUrl;

  return (
    <div className="min-h-[100dvh] bg-[#050505] text-white relative flex flex-col selection:bg-[#E50914]/30">
      {/* 沉浸式全屏背景 Immersive Backdrop */}
      {backdropUrl && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Image
            src={backdropUrl}
            alt="Backdrop"
            fill
            unoptimized={true}
            className="object-cover opacity-30 brightness-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/80 to-transparent" />
          <div className="absolute inset-0 backdrop-blur-3xl bg-black/40" />
        </div>
      )}

      {/* 导航 */}
      <header className="relative z-10 px-6 py-8 md:px-12 shrink-0">
        <Link href="/" className="inline-flex items-center text-white/70 hover:text-white font-medium text-sm transition-colors group">
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          返回搜索
        </Link>
      </header>

      {/* 主体内容区 - 标准三栏结构 (左栏：海报+信息，中栏：计算器，右栏：配置库) */}
      <div className="relative z-10 flex flex-col xl:flex-row gap-8 lg:gap-10 max-w-[1600px] mx-auto px-6 md:px-12 flex-1 w-full pb-20 items-start">
        
        {/* 第 1 栏：海报与信息 (垂直堆叠) */}
        <div className="w-full xl:w-[320px] shrink-0 flex flex-col space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100 fill-mode-both mx-auto xl:mx-0">
          <div className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-[#111111] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 relative ring-1 ring-white/10">
             {posterUrl ? (
               <Image
                 src={posterUrl}
                 alt={drama.name || "海报"}
                 fill
                 unoptimized={true}
                 className="object-cover"
               />
             ) : (
               <div className="w-full h-full flex items-center justify-center text-white/20">暂无海报</div>
             )}
          </div>
          
          <div className="flex flex-col text-center xl:text-left">
            <h1 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight drop-shadow-md">{drama.name || drama.original_name}</h1>
            {drama.original_name && drama.name !== drama.original_name && (
              <h2 className="text-white/50 text-lg mb-5 font-light">{drama.original_name}</h2>
            )}
            <div className="flex flex-wrap justify-center xl:justify-start gap-2 mb-5">
              {drama.genres?.map((g: any) => (
                <Badge key={g.id} variant="outline" className="border-white/20 text-white/70 bg-white/5 backdrop-blur-sm px-3 py-1 font-normal">
                  {g.name}
                </Badge>
              ))}
            </div>
            <p className="text-sm text-white/60 leading-relaxed font-light text-left">
              {drama.overview || "暂无该剧的中文简介。"}
            </p>
          </div>
        </div>

        {/* 第 2 栏：操作台 (计算器) */}
        <div className="flex-1 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 fill-mode-both">
          <TimecodeCalculator 
            dramaId={id} 
            globalOffsetId={globalOffsets.length > 0 ? globalOffsets[0].id : null}
          />
        </div>

        {/* 第 3 栏：数据舱 (同步配置库) */}
        <div className="flex-1 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 fill-mode-both">
          <ConfigLibrary
            dramaId={id}
            globalOffsetRecord={globalOffsets.length > 0 ? globalOffsets[0] : null}
            episodeOffsets={episodeOffsets}
            allEpisodes={allEpisodes}
          />
        </div>

      </div>
    </div>
  );
}
