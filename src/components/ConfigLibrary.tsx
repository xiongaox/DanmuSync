"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Check, X } from "lucide-react";

function formatOffsetStr(seconds: number): string {
  const sign = seconds >= 0 ? '+' : '-';
  const abs = Math.abs(seconds);
  const m = Math.floor(abs / 60).toString().padStart(2, '0');
  const s = (abs % 60).toString().padStart(2, '0');
  return `${sign}${m}:${s}`;
}

function parseTimecode(tc: string): number {
  if (!tc) return 0;
  const isNeg = tc.startsWith('-');
  const clean = tc.replace(/^[+-]/, '');
  const parts = clean.split(':').map(Number);
  let total = 0;
  if (parts.length === 2) total = parts[0] * 60 + parts[1];
  else if (parts.length === 3) total = parts[0] * 3600 + parts[1] * 60 + parts[2];
  else total = Number(clean) || 0;
  return isNeg ? -total : total;
}

type OffsetRecord = {
  id: number;
  tmdbId: number;
  season: number | null;
  episode: number | null;
  offsetInSeconds: number;
};

type EpisodeInfo = {
  season: number;
  episode: number;
  name: string;
  key: string;
};

export function ConfigLibrary({
  dramaId,
  globalOffsetRecord,
  episodeOffsets,
  allEpisodes,
}: {
  dramaId: string;
  globalOffsetRecord: OffsetRecord | null;
  episodeOffsets: OffsetRecord[];
  allEpisodes: EpisodeInfo[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const episodeOffsetMap = new Map<string, OffsetRecord>();
  episodeOffsets.forEach(eo => {
    const key = `S${String(eo.season).padStart(2, '0')}E${String(eo.episode).padStart(2, '0')}`;
    episodeOffsetMap.set(key, eo);
  });

  const globalOffset = globalOffsetRecord?.offsetInSeconds ?? null;

  const startEdit = (record: OffsetRecord) => {
    setEditingId(record.id);
    setEditValue(formatOffsetStr(record.offsetInSeconds));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const saveEdit = async (record: OffsetRecord) => {
    setIsLoading(true);
    try {
      const newOffset = parseTimecode(editValue);
      await fetch('/api/offsets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tmdbId: record.tmdbId,
          season: record.season,
          episode: record.episode,
          offsetInSeconds: newOffset,
        }),
      });
      setEditingId(null);
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setIsLoading(true);
    try {
      await fetch(`/api/offsets?id=${id}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-black/40 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[calc(100vh-160px)]">
      
      <div className="border-b border-white/10 bg-transparent px-8 pt-8 pb-6 flex flex-col space-y-1.5 shrink-0">
        <h3 className="text-xl font-bold tracking-tight text-white/90">同步配置库</h3>
        <div className="text-white/50 text-sm mt-2 font-light">
          已为此剧集设定的弹幕偏移。
        </div>
      </div>

      {/* 全局偏移 - 固定不滚动 */}
      <div className="px-8 pt-8 pb-4 shrink-0">
        <div className={`flex items-center justify-between p-4 rounded-xl border transition-colors group ${globalOffsetRecord ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white/5 border-white/5 border-dashed opacity-60'}`}>
          <div>
            <div className={`font-semibold text-sm ${globalOffsetRecord ? 'text-white/90' : 'text-white/70'}`}>全局时间差</div>
            <div className={`text-xs mt-1 ${globalOffsetRecord ? 'text-white/50' : 'text-white/40'}`}>
              {globalOffsetRecord ? '默认应用于未单独配置的集数' : '暂未配置全局偏移'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {globalOffsetRecord && editingId === globalOffsetRecord.id ? (
              <div className="flex items-center gap-1.5">
                <Input
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-20 h-8 text-xs font-mono text-center bg-white/5 border-white/20 text-white"
                />
                <button disabled={isLoading} onClick={() => saveEdit(globalOffsetRecord)} className="p-1 text-green-400 hover:text-green-300 transition-colors">
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button onClick={cancelEdit} className="p-1 text-white/40 hover:text-white transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className={`font-mono px-3 py-1.5 rounded-md font-bold ${globalOffsetRecord ? 'text-[#E50914] bg-[#E50914]/10 shadow-inner' : 'text-white/30 bg-white/5'}`}>
                  {globalOffset !== null ? formatOffsetStr(globalOffset) : '--:--'}
                </div>
                {globalOffsetRecord && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => startEdit(globalOffsetRecord)} className="p-1.5 text-white/40 hover:text-white transition-colors">
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button disabled={isLoading} onClick={() => handleDelete(globalOffsetRecord.id)} className="p-1.5 text-white/40 hover:text-[#E50914] transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* 剧集列表 - 可滚动区域 */}
      {allEpisodes.length > 0 && (
        <div className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-8 pb-8">
          <Separator className="bg-white/10 mb-4" />
          <div className="space-y-2">
            {allEpisodes.map(ep => {
              const epRecord = episodeOffsetMap.get(ep.key);
              const hasCustom = !!epRecord;
              return (
                <div key={ep.key} className="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-white/5 transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-white/30 shrink-0 w-12">E{String(ep.episode).padStart(2, '0')}</span>
                    <span className="text-sm text-white/70 truncate">{ep.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {hasCustom && editingId === epRecord.id ? (
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-20 h-7 text-xs font-mono text-center bg-white/5 border-white/20 text-white"
                        />
                        <button disabled={isLoading} onClick={() => saveEdit(epRecord)} className="p-1 text-green-400 hover:text-green-300 transition-colors">
                          <Check className="w-3 h-3" />
                        </button>
                        <button onClick={cancelEdit} className="p-1 text-white/40 hover:text-white transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : hasCustom ? (
                      <>
                        <div className="font-mono text-xs text-[#E50914] bg-[#E50914]/10 px-2.5 py-1 rounded font-bold">
                          {formatOffsetStr(epRecord.offsetInSeconds)}
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => startEdit(epRecord)} className="p-1 text-white/40 hover:text-white transition-colors">
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button disabled={isLoading} onClick={() => handleDelete(epRecord.id)} className="p-1 text-white/40 hover:text-[#E50914] transition-colors">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </>
                    ) : globalOffset !== null ? (
                      <div className="font-mono text-xs text-white/20 px-2.5 py-1 rounded">
                        继承全局
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
