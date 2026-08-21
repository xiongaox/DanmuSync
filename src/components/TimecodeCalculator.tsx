"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function parseTimecode(tc: string): number {
  if (!tc) return 0;
  const parts = tc.split(':').map(Number);
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return Number(tc) || 0;
}

function formatOffset(seconds: number): string {
  const sign = seconds >= 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const m = Math.floor(abs / 60).toString().padStart(2, '0');
  const s = (abs % 60).toString().padStart(2, '0');
  return `${sign}${m}:${s}`;
}

export function TimecodeCalculator({ dramaId }: { dramaId: string }) {
  const router = useRouter();
  const [hxTime, setHxTime] = useState("");
  const [embyTime, setEmbyTime] = useState("");
  const [offset, setOffset] = useState<number | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [showEpisodeInput, setShowEpisodeInput] = useState(false);
  const [season, setSeason] = useState("1");
  const [episode, setEpisode] = useState("1");

  const calculate = () => {
    const t1 = parseTimecode(hxTime);
    const t2 = parseTimecode(embyTime);
    const diff = t2 - t1;
    setOffset(diff);
  };

  const handleSave = async (isGlobal: boolean) => {
    if (offset === null) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/offsets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tmdbId: dramaId,
          season: isGlobal ? null : parseInt(season),
          episode: isGlobal ? null : parseInt(episode),
          offsetInSeconds: offset
        })
      });

      if (!res.ok) throw new Error("保存失败");

      setShowEpisodeInput(false);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("保存失败，请检查网络");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-black/40 backdrop-blur-2xl border border-white/10 text-white shadow-2xl rounded-2xl overflow-hidden">
      <CardHeader className="border-b border-white/10 bg-white/5 pb-6">
        <CardTitle className="text-xl font-bold tracking-tight text-white/90">弹幕时间轴同步</CardTitle>
        <CardDescription className="text-white/50 text-sm mt-2 font-light">
          寻找两端画面中同一句台词，输入它们的时间码 (如 01:25) 以得出精确差值。
        </CardDescription>
      </CardHeader>
      
      <CardContent className="p-8 space-y-8">
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="text-xs text-white/50 tracking-widest uppercase font-medium">韩小圈 (已删减)</label>
            <Input 
              placeholder="00:00" 
              value={hxTime}
              onChange={(e) => setHxTime(e.target.value)}
              className="font-mono text-2xl h-14 bg-white/5 border-white/10 text-white focus-visible:ring-[#E50914] focus-visible:border-[#E50914] placeholder:text-white/20 text-center rounded-xl shadow-inner transition-all"
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs text-white/50 tracking-widest uppercase font-medium">Emby (完整版)</label>
            <Input 
              placeholder="00:00" 
              value={embyTime}
              onChange={(e) => setEmbyTime(e.target.value)}
              className="font-mono text-2xl h-14 bg-white/5 border-white/10 text-white focus-visible:ring-[#E50914] focus-visible:border-[#E50914] placeholder:text-white/20 text-center rounded-xl shadow-inner transition-all"
            />
          </div>
        </div>

        <Button 
          onClick={calculate}
          className="w-full h-12 bg-[#E50914] text-white hover:bg-[#B80710] font-bold text-lg rounded-xl shadow-[0_0_15px_rgba(229,9,20,0.4)] transition-all duration-300 hover:shadow-[0_0_25px_rgba(229,9,20,0.6)]"
        >
          计算时间差
        </Button>

        {offset !== null && (
          <div className="mt-8 p-6 rounded-xl bg-black/60 border border-white/5 flex flex-col items-center justify-center space-y-6 shadow-inner animate-in zoom-in-95 duration-500">
            <div className="text-center">
              <span className="text-xs text-white/40 tracking-widest uppercase block mb-2 font-medium">基准偏移结果</span>
              <span className="text-5xl font-mono text-[#E50914] font-bold drop-shadow-md">
                {formatOffset(offset)}
              </span>
              <p className="text-sm text-white/60 mt-3 font-light">
                Emby 画面比韩小圈 <strong className="text-white font-medium">{offset > 0 ? '慢' : '快'}</strong> {Math.abs(offset)} 秒
              </p>
            </div>
            
            {/* 可视化动画条 */}
            <div className="w-full h-20 relative overflow-hidden flex flex-col justify-center space-y-4 px-8 mt-4 bg-white/5 rounded-xl border border-white/5">
               <div className="h-1 bg-white/20 relative w-full self-center rounded-full">
                  <div className="absolute left-0 -top-6 text-[10px] text-white/40 font-mono tracking-wider">韩小圈</div>
                  <div className="absolute left-1/2 w-2 h-2 -ml-1 -mt-0.5 rounded-full bg-white shadow-[0_0_8px_white]"></div>
               </div>
               <div 
                 className="h-1 bg-[#E50914] relative w-full self-center rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
                 style={{ transform: `translateX(${Math.max(Math.min(offset * 2, 40), -40)}%)` }}
               >
                  <div className="absolute left-0 -bottom-6 text-[10px] text-[#E50914] font-mono tracking-wider">EMBY</div>
                  <div className="absolute left-1/2 w-2 h-2 -ml-1 -mt-0.5 rounded-full bg-[#E50914] shadow-[0_0_12px_rgba(229,9,20,1)]"></div>
               </div>
            </div>
            
            <div className="w-full pt-6 mt-4 border-t border-white/10 flex flex-col gap-4">
                {!showEpisodeInput ? (
                  <div className="flex gap-3 w-full">
                    <Button disabled={isSaving} onClick={() => handleSave(true)} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10 hover:text-white bg-transparent h-11 rounded-lg">
                      {isSaving ? "保存中..." : "保存为全局偏移"}
                    </Button>
                    <Button disabled={isSaving} onClick={() => setShowEpisodeInput(true)} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10 hover:text-white bg-transparent h-11 rounded-lg">
                      保存为单集特例
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 p-5 bg-black/50 rounded-xl border border-white/10 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex gap-4">
                       <div className="flex-1 space-y-2">
                         <label className="text-xs text-white/50 tracking-wider">季 (Season)</label>
                         <Input type="number" value={season} onChange={e=>setSeason(e.target.value)} className="bg-white/5 border-white/10 text-white focus-visible:ring-white/20 h-10 text-center" />
                       </div>
                       <div className="flex-1 space-y-2">
                         <label className="text-xs text-white/50 tracking-wider">集 (Episode)</label>
                         <Input type="number" value={episode} onChange={e=>setEpisode(e.target.value)} className="bg-white/5 border-white/10 text-white focus-visible:ring-white/20 h-10 text-center" />
                       </div>
                    </div>
                    <div className="flex gap-3">
                       <Button disabled={isSaving} onClick={() => setShowEpisodeInput(false)} variant="ghost" className="flex-1 text-white/50 hover:text-white hover:bg-white/10 h-10">取消</Button>
                       <Button disabled={isSaving} onClick={() => handleSave(false)} className="flex-1 bg-[#E50914] text-white hover:bg-[#B80710] h-10">
                         {isSaving ? "保存中..." : "确认保存单集"}
                       </Button>
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
