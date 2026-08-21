import { getKdramaDetails } from "@/lib/tmdb";
import { TimecodeCalculator } from "@/components/TimecodeCalculator";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { db } from "@/db";
import { offsets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";

export const dynamic = 'force-dynamic';

function formatOffsetStr(seconds: number): string {
  const sign = seconds >= 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const m = Math.floor(abs / 60).toString().padStart(2, '0');
  const s = (abs % 60).toString().padStart(2, '0');
  return `${sign}${m}:${s}`;
}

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

      {/* 主体内容区 - 三栏结构 (Poster | Info | Tools) */}
      <div className="relative z-10 flex flex-col lg:flex-row gap-8 xl:gap-12 max-w-[1600px] mx-auto px-6 md:px-12 flex-1 w-full pb-20 items-start">
        
        {/* 第 1 栏：浮雕海报 */}
        <div className="w-full sm:w-[280px] lg:w-[280px] xl:w-[320px] shrink-0 flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-100 fill-mode-both mx-auto lg:mx-0">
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
        </div>

        {/* 第 2 栏：影视信息 */}
        <div className="w-full lg:w-[320px] xl:w-[400px] shrink-0 flex flex-col animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200 fill-mode-both text-center lg:text-left mt-6 lg:mt-0">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 tracking-tight drop-shadow-md">{drama.name || drama.original_name}</h1>
          {drama.original_name && drama.name !== drama.original_name && (
            <h2 className="text-white/50 text-lg mb-6 font-light">{drama.original_name}</h2>
          )}
          <div className="flex flex-wrap justify-center lg:justify-start gap-2 mb-6">
            {drama.genres?.map((g: any) => (
              <Badge key={g.id} variant="outline" className="border-white/20 text-white/70 bg-white/5 backdrop-blur-sm px-3 py-1 font-normal">
                {g.name}
              </Badge>
            ))}
          </div>
          <p className="text-sm md:text-base text-white/60 leading-relaxed font-light text-left">
            {drama.overview || "暂无该剧的中文简介。"}
          </p>
        </div>

        {/* 第 3 栏：计算器与列表 */}
        <div className="flex-1 flex flex-col space-y-8 w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300 fill-mode-both mt-8 lg:mt-0">
          
          <TimecodeCalculator dramaId={id} />

          <div className="bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/10 p-6 md:p-8 shadow-2xl">
            <h3 className="text-xl font-bold mb-1 tracking-tight text-white/90">同步配置库</h3>
            <p className="text-sm text-white/50 mb-6">
              已为此剧集设定的弹幕偏移。
              <br/>
              <span className="text-[#E50914] text-xs mt-1 inline-block font-medium bg-[#E50914]/10 px-2 py-0.5 rounded">
                💡 若需更新，请在上方重新保存，即可覆盖原数据。
              </span>
            </p>
            
            <div className="space-y-3">
              {globalOffsets.length > 0 ? globalOffsets.map(go => (
                <div key={go.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                  <div>
                    <div className="font-semibold text-white/90 text-sm">全局时间差</div>
                    <div className="text-xs text-white/50 mt-1">默认应用于未单独配置的集数</div>
                  </div>
                  <div className="font-mono text-[#E50914] bg-[#E50914]/10 px-3 py-1.5 rounded-md font-bold shadow-inner">
                    {formatOffsetStr(go.offsetInSeconds)}
                  </div>
                </div>
              )) : (
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 border-dashed opacity-60">
                  <div>
                    <div className="font-semibold text-white/70 text-sm">全局时间差</div>
                    <div className="text-xs text-white/40 mt-1">暂未配置全局偏移</div>
                  </div>
                  <div className="font-mono text-white/30 bg-white/5 px-3 py-1.5 rounded-md font-bold">
                    --:--
                  </div>
                </div>
              )}

              {episodeOffsets.length > 0 && <Separator className="bg-white/10 my-4" />}
              
              {episodeOffsets.map(eo => (
                <div key={eo.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                  <div>
                    <div className="font-semibold text-white/90 text-sm">S{String(eo.season).padStart(2, '0')} E{String(eo.episode).padStart(2, '0')}</div>
                    <div className="text-xs text-white/50 mt-1">单集特例覆盖</div>
                  </div>
                  <div className="font-mono text-white bg-white/10 px-3 py-1.5 rounded-md font-bold shadow-inner">
                    {formatOffsetStr(eo.offsetInSeconds)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
