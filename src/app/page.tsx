import { db } from "@/db";
import { offsets } from "@/db/schema";
import { getKdramaDetails } from "@/lib/tmdb";
import { Search, Play } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const dynamic = 'force-dynamic';

// 每10分钟轮换一次热门韩剧海报作为背景
async function getRotatingBackdrop() {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/discover/tv?with_original_language=ko&sort_by=popularity.desc&language=zh-CN`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          accept: 'application/json'
        },
        next: { revalidate: 3600 } // API请求缓存1小时
      }
    );
    const data = await res.json();
    if (data && data.results && data.results.length > 0) {
      // 基于当前时间戳计算，每10分钟 (600,000ms) 轮换到下一个索引
      const cycleIndex = Math.floor(Date.now() / (1000 * 60 * 10)) % data.results.length;
      return data.results[cycleIndex]?.backdrop_path || null;
    }
  } catch (error) {
    console.error("Failed to fetch backdrop:", error);
  }
  return null;
}

export default async function Home() {
  const savedOffsets = await db.select().from(offsets);
  const uniqueTmdbIds = Array.from(new Set(savedOffsets.map((o: any) => o.tmdbId)));
  
  const libraryDramas = await Promise.all(
    uniqueTmdbIds.slice(0, 24).map(id => getKdramaDetails(id.toString()).catch(() => null))
  );
  const validDramas = libraryDramas.filter(Boolean);

  const backdropPath = await getRotatingBackdrop();
  const backdropUrl = backdropPath ? `https://image.tmdb.org/t/p/original${backdropPath}` : null;

  return (
    <div className="min-h-[100dvh] bg-[#050505] text-[#E0E0E0] relative overflow-hidden flex flex-col">
      
      {/* 沉浸式海报背景层 - 提高了清晰度，取消了模糊滤镜 */}
      {backdropUrl && (
        <div className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-1000">
          <Image
            src={backdropUrl}
            alt="Backdrop"
            fill
            unoptimized={true}
            className="object-cover opacity-30 brightness-90"
          />
          {/* 红色环境光晕叠加 */}
          <div className="absolute inset-0 bg-[#E50914]/5 mix-blend-overlay" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/95 via-[#050505]/40 to-[#050505]/95" />
          <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-[#E50914]/20 blur-[150px] rounded-full z-0"></div>
        </div>
      )}

      <Tabs defaultValue="search" className="w-full relative z-10 flex flex-col flex-1">
        
        {/* Netflix-style 顶部全局导航栏 */}
        <header className="fixed top-0 left-0 w-full z-50 bg-gradient-to-b from-[#050505] via-[#050505]/80 to-transparent pt-6 pb-12 px-8 md:px-16 flex items-center gap-8 md:gap-12">
          <div className="text-[#E50914] text-2xl md:text-3xl font-extrabold tracking-tighter drop-shadow-md">
            DanmuSync
          </div>
          <TabsList className="bg-transparent border-none p-0 h-auto flex gap-6 md:gap-8">
            <TabsTrigger 
              value="search" 
              className="!bg-transparent !shadow-none !border-none !outline-none focus-visible:ring-0 px-2 py-2 text-white/50 hover:text-white data-[state=active]:text-white data-[state=active]:font-bold text-base md:text-lg transition-colors"
            >
              搜索
            </TabsTrigger>
            <TabsTrigger 
              value="library" 
              className="!bg-transparent !shadow-none !border-none !outline-none focus-visible:ring-0 px-2 py-2 text-white/50 hover:text-white data-[state=active]:text-white data-[state=active]:font-bold text-base md:text-lg transition-colors"
            >
              片库
            </TabsTrigger>
          </TabsList>
        </header>

        {/* 主内容区 (搜索) - 居中对齐 */}
        <TabsContent value="search" className="flex-1 flex flex-col justify-center items-center px-6 md:px-12 animate-in fade-in slide-in-from-bottom-4 duration-700 mt-0 data-[state=active]:flex">
          <div className="w-full max-w-4xl mx-auto flex flex-col items-center -mt-20">
            <h2 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight text-white drop-shadow-2xl text-center">
              精准同步。沉浸观影。
            </h2>
            <p className="text-white/70 text-base md:text-lg mb-12 text-center max-w-2xl font-light drop-shadow-md">
              输入剧集名称，为您喜爱的韩剧找到最精准的弹幕时间轴补偿，享受完美无缝的本地播放体验。
            </p>
            <form action="/search" className="w-full max-w-2xl relative group">
              <input 
                type="text" 
                name="q" 
                autoComplete="off"
                placeholder="搜索任意韩剧 (如：鬼怪、黑暗荣耀)..." 
                className="w-full bg-black/50 backdrop-blur-md border border-white/20 text-white text-lg rounded-full py-4 pl-8 pr-16 focus:outline-none focus:border-[#E50914]/80 focus:bg-black/80 transition-all shadow-2xl placeholder:text-white/40 [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] [&:-webkit-autofill]:shadow-[0_0_0px_1000px_rgba(0,0,0,0.5)_inset]"
                required
              />
              <button 
                type="submit" 
                className="absolute right-2 top-2 bottom-2 aspect-square bg-[#E50914] hover:bg-[#B80710] rounded-full flex items-center justify-center transition-colors shadow-lg"
              >
                <Search className="w-5 h-5 text-white" />
              </button>
            </form>
          </div>
        </TabsContent>
        
        {/* 主内容区 (片库) */}
        <TabsContent value="library" className="flex-1 px-8 md:px-16 lg:px-24 pt-36 md:pt-40 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700 w-full max-w-[1800px] mx-auto data-[state=active]:block">
          {validDramas.length === 0 ? (
            <div className="text-center py-32 text-white/40 font-light mt-10">
              <p className="text-xl">空空如也。去搜索一部喜欢的剧吧。</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-x-6 gap-y-12">
              {validDramas.map((show: any) => (
                <Link key={show.id} href={`/drama/${show.id}`} className="group relative block">
                  <div className="aspect-[2/3] w-full rounded-md overflow-hidden bg-[#111111] relative shadow-lg group-hover:shadow-[#E50914]/20 group-hover:shadow-2xl transition-all duration-500 transform group-hover:-translate-y-2">
                    {show.poster_path ? (
                      <Image
                        src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
                        alt={show.name || show.original_name}
                        fill
                        unoptimized={true}
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/20 text-sm">
                        暂无海报
                      </div>
                    )}
                    {/* 流媒体风格暗角 */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* Hover播放图标 */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                        <Play className="w-5 h-5 text-white fill-white ml-1" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <h2 className="font-semibold text-white/90 text-sm md:text-base leading-tight group-hover:text-white transition-colors line-clamp-1">
                      {show.name || show.original_name}
                    </h2>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
