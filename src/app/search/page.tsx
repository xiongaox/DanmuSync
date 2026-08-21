import { searchKdrama } from "@/lib/tmdb";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  if (!q) {
    return (
      <div className="min-h-screen bg-[#121212] text-white p-8">
        <p>请输入搜索词。</p>
      </div>
    );
  }

  const data = await searchKdrama(q);
  const results = data.results || [];

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 md:p-12 relative overflow-hidden">
      {/* 沉浸式环境光 */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#E50914]/5 blur-[120px] rounded-full pointer-events-none z-0"></div>

      <div className="relative z-10">
        <header className="mb-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <Link href="/" className="text-[#E50914] hover:text-white font-bold tracking-widest uppercase text-sm mb-2 block transition-colors">
              ← 返回首页
            </Link>
            <h1 className="text-3xl font-extrabold tracking-tight drop-shadow-md">
              <span className="text-[#E50914]">"{q}"</span> 的搜索结果
            </h1>
          </div>
          
          <form action="/search" className="relative w-full md:w-72 group">
            <input 
              type="text" 
              name="q" 
              autoComplete="off"
              defaultValue={q}
              placeholder="搜索其他剧集..."
              className="w-full bg-white/5 backdrop-blur-md border border-white/10 text-sm rounded-full py-2.5 pl-10 pr-4 focus:border-[#E50914]/50 focus:bg-white/10 focus:outline-none transition-all text-white placeholder:text-white/30 shadow-lg [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s] [&:-webkit-autofill]:shadow-[0_0_0px_1000px_rgba(0,0,0,0.5)_inset]"
            />
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-white/40 group-focus-within:text-[#E50914] transition-colors" />
          </form>
        </header>

        {results.length === 0 ? (
          <div className="text-center py-32 text-white/40 font-light">
            <p className="text-xl">未找到与 "{q}" 相关的剧集。</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-10">
            {results.map((show: any) => (
              <Link key={show.id} href={`/drama/${show.id}`} className="group relative block">
                <div className="aspect-[2/3] w-full rounded-md overflow-hidden bg-[#111111] border border-white/5 relative shadow-lg group-hover:shadow-[#E50914]/20 group-hover:shadow-2xl transition-all duration-500 transform group-hover:-translate-y-2">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                      <div className="w-3 h-3 bg-white ml-1" style={{ clipPath: 'polygon(0 0, 0 100%, 100% 50%)' }} />
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <h2 className="font-semibold text-white/90 text-sm md:text-sm leading-tight group-hover:text-white transition-colors line-clamp-1">
                    {show.name || show.original_name}
                  </h2>
                  <div className="flex items-center text-[10px] text-white/40 mt-1 space-x-2">
                    {show.first_air_date && <span>{show.first_air_date.substring(0, 4)}</span>}
                    {show.vote_average > 0 && (
                      <span className="flex items-center text-[#E50914] font-medium">
                        ★ {show.vote_average.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
