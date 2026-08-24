"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2, Bookmark } from "lucide-react";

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
  if (seconds === 0) return "+00:00";
  const sign = seconds > 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const m = Math.floor(abs / 60).toString().padStart(2, '0');
  const s = (abs % 60).toString().padStart(2, '0');
  return `${sign}${m}:${s}`;
}

export function TimecodeCalculator({ dramaId, globalOffsetId }: { dramaId: string, globalOffsetId: number | null }) {
  const router = useRouter();
  const [hxTime, setHxTime] = useState("");
  const [embyTime, setEmbyTime] = useState("");
  const [offset, setOffset] = useState<number>(0);
  const [hasCalculated, setHasCalculated] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [showEpisodeInput, setShowEpisodeInput] = useState(false);
  const [season, setSeason] = useState("1");
  const [episode, setEpisode] = useState("1");

  const calculate = () => {
    const t1 = parseTimecode(hxTime);
    const t2 = parseTimecode(embyTime);
    const diff = t2 - t1;
    setOffset(diff);
    setHasCalculated(true);
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    let val = e.target.value.replace(/\D/g, ''); // 只保留数字
    if (val.length > 6) val = val.slice(0, 6); // 最大支持 HHMMSS
    
    let formatted = val;
    if (val.length >= 5) {
      formatted = `${val.slice(0, 2)}:${val.slice(2, 4)}:${val.slice(4)}`;
    } else if (val.length >= 3) {
      formatted = `${val.slice(0, 2)}:${val.slice(2)}`;
    }
    setter(formatted);
  };

  const handleMarkToggle = async () => {
    setIsSaving(true);
    try {
      if (globalOffsetId) {
        // Remove mark
        const res = await fetch(`/api/offsets?id=${globalOffsetId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error("移除失败");
      } else {
        // Add mark
        const res = await fetch('/api/offsets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tmdbId: dramaId,
            season: null,
            episode: null,
            offsetInSeconds: 0
          })
        });
        if (!res.ok) throw new Error("保存失败");
      }
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("操作失败，请检查网络");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async (isGlobal: boolean) => {
    if (!hasCalculated) return;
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
    <div className="bg-black/40 backdrop-blur-2xl border border-white/10 text-white shadow-2xl rounded-2xl overflow-hidden flex flex-col">
      {/* Header - 与右侧栏完全一致的结构和间距 */}
      <div className="border-b border-white/10 bg-transparent px-8 pt-8 pb-6 flex flex-col space-y-1.5">
        <h3 className="text-xl font-bold tracking-tight text-white/90">弹幕时间轴同步</h3>
        <div className="text-white/50 text-sm mt-2 font-light">
          输入两端画面同一句台词的时间码 (如 01:25) 以计算精确差值。
        </div>
      </div>
      
      <div className="p-8 space-y-8">
        <div className="grid grid-cols-2 gap-6">
          {/* 优化3：减小标签和输入框的间隙 (space-y-1)，缩小输入框高度 (h-11) */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/50 tracking-widest uppercase font-medium">韩小圈 (已删减)</label>
            <Input 
              placeholder="00:00" 
              inputMode="numeric"
              maxLength={8}
              value={hxTime}
              onChange={(e) => handleTimeChange(e, setHxTime)}
              className="font-mono text-xl h-11 bg-white/5 border-white/10 text-white focus-visible:ring-[#E50914] focus-visible:border-[#E50914] placeholder:text-white/20 text-center rounded-xl shadow-inner transition-all [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/50 tracking-widest uppercase font-medium">Emby (完整版)</label>
            <Input 
              placeholder="00:00" 
              inputMode="numeric"
              maxLength={8}
              value={embyTime}
              onChange={(e) => handleTimeChange(e, setEmbyTime)}
              className="font-mono text-xl h-11 bg-white/5 border-white/10 text-white focus-visible:ring-[#E50914] focus-visible:border-[#E50914] placeholder:text-white/20 text-center rounded-xl shadow-inner transition-all [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s]"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button 
            onClick={calculate}
            className="flex-[7] h-12 bg-[#E50914] text-white hover:bg-[#B80710] font-bold text-lg rounded-xl shadow-[0_0_15px_rgba(229,9,20,0.4)] transition-all duration-300 hover:shadow-[0_0_25px_rgba(229,9,20,0.6)]"
          >
            计算时间差
          </Button>
          <Button 
            onClick={handleMarkToggle}
            disabled={isSaving}
            variant="outline"
            className={`flex-[3] h-12 font-bold text-lg rounded-xl transition-all duration-300 ${
              globalOffsetId 
                ? "border-[#E50914]/50 text-[#E50914] hover:bg-[#E50914]/10 bg-transparent" 
                : "border-white/20 text-white hover:bg-white/10 bg-white/5"
            }`}
          >
            {isSaving ? "..." : globalOffsetId ? (
              <>
                <Trash2 className="w-5 h-5 mr-1" />
                移除
              </>
            ) : (
              <>
                <Bookmark className="w-5 h-5 mr-1" />
                标记
              </>
            )}
          </Button>
        </div>

        {/* 优化2：去掉多余的黑色背景 div，让结果直接流排，并缩小与上方按钮的间距 */}
        <div className="w-full flex flex-col items-center justify-center space-y-6 animate-in fade-in duration-500 pt-2">
          <div className="text-center">
            <span className="text-xs text-white/40 tracking-widest uppercase block mb-2 font-medium">基准偏移结果</span>
            <span className="text-5xl font-mono text-[#E50914] font-bold drop-shadow-md">
              {formatOffset(offset)}
            </span>
            <p className="text-sm text-white/60 mt-3 font-light">
              Emby 画面比韩小圈 <strong className="text-white font-medium">{offset >= 0 ? '快' : '慢'}</strong> {Math.abs(offset)} 秒
            </p>
          </div>
          
          {/* 优化5：时间轴设计更宽松，调整高度与边距达到视觉平衡 (h-36, px-6) */}
          <div className="w-full h-36 relative overflow-hidden flex flex-col justify-center space-y-8 px-6 bg-white/5 rounded-xl border border-white/5">
             <div className="h-1 bg-white/20 relative w-full self-center rounded-full">
                <div className="absolute left-0 -top-8 text-[10px] text-white/40 font-mono tracking-wider">韩小圈</div>
                <div className="absolute left-1/2 w-2 h-2 -ml-1 -mt-0.5 rounded-full bg-white shadow-[0_0_8px_white]"></div>
             </div>
             <div 
               className="h-1 bg-[#E50914] relative w-full self-center rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
               style={{ transform: `translateX(${Math.max(Math.min(offset * 2, 40), -40)}%)` }}
             >
                <div className="absolute left-0 -bottom-8 text-[10px] text-[#E50914] font-mono tracking-wider">EMBY</div>
                <div className="absolute left-1/2 w-2 h-2 -ml-1 -mt-0.5 rounded-full bg-[#E50914] shadow-[0_0_12px_rgba(229,9,20,1)]"></div>
             </div>
          </div>
          
          {/* 优化2：仅在计算出结果后显示保存按钮 */}
          {hasCalculated && (
            <div className="w-full pt-4 mt-2 border-t border-white/10 flex flex-col gap-4 animate-in fade-in duration-500">
                {!showEpisodeInput ? (
                  <div className="flex gap-3 w-full">
                    {/* 优化4：精简文案，增加高度 h-[52px]，加粗字体 */}
                    <Button disabled={isSaving} onClick={() => handleSave(true)} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10 hover:text-white bg-transparent h-[52px] text-base font-semibold rounded-xl">
                      {isSaving ? "保存中..." : "保存全局"}
                    </Button>
                    <Button disabled={isSaving} onClick={() => setShowEpisodeInput(true)} variant="outline" className="flex-1 border-white/20 text-white hover:bg-white/10 hover:text-white bg-transparent h-[52px] text-base font-semibold rounded-xl">
                      保存单集
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 p-5 bg-black/50 rounded-xl border border-white/10 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex gap-4">
                       <div className="flex-1 space-y-3">
                         <label className="text-xs text-white/50 tracking-wider">季 (Season)</label>
                         <Input type="number" value={season} onChange={e=>setSeason(e.target.value)} className="bg-white/5 border-white/10 text-white focus-visible:ring-white/20 h-10 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s]" />
                       </div>
                       <div className="flex-1 space-y-3">
                         <label className="text-xs text-white/50 tracking-wider">集 (Episode)</label>
                         <Input type="number" value={episode} onChange={e=>setEpisode(e.target.value)} className="bg-white/5 border-white/10 text-white focus-visible:ring-white/20 h-10 text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [&:-webkit-autofill]:bg-transparent [&:-webkit-autofill]:[-webkit-text-fill-color:white] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s]" />
                       </div>
                    </div>
                    <div className="flex gap-3">
                       <Button disabled={isSaving} onClick={() => setShowEpisodeInput(false)} variant="ghost" className="flex-1 text-white/50 hover:text-white hover:bg-white/10 h-10">取消</Button>
                       <Button disabled={isSaving} onClick={() => handleSave(false)} className="flex-1 bg-[#E50914] text-white hover:bg-[#B80710] h-10 font-semibold">
                         {isSaving ? "保存中..." : "确认保存"}
                       </Button>
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
