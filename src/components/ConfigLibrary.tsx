"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Pencil, Trash2 } from "lucide-react";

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

/** 悬停时隐藏时间、显示编辑/删除按钮的交互组件 */
function OffsetActions({
  record,
  onSave,
  onDelete,
}: {
  record: OffsetRecord;
  onSave: (record: OffsetRecord, newOffset: number) => void;
  onDelete: (id: number) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    setEditValue(formatOffsetStr(record.offsetInSeconds));
    setIsEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const confirmEdit = () => {
    const newOffset = parseTimecode(editValue);
    onSave(record, newOffset);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') confirmEdit();
    if (e.key === 'Escape') setIsEditing(false);
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={confirmEdit}
        className="w-24 h-8 text-sm font-mono text-center bg-white/10 border-[#E50914]/50 text-white focus-visible:ring-[#E50914] rounded-md"
      />
    );
  }

  return (
    <div className="relative group/offset shrink-0 ml-3">
      {/* 时间数值 - 悬停时隐藏 */}
      <div className="font-mono text-base text-[#E50914] bg-[#E50914]/10 px-4 py-2 rounded-lg font-bold group-hover/offset:opacity-0 transition-opacity">
        {formatOffsetStr(record.offsetInSeconds)}
      </div>
      {/* 编辑/删除按钮 - 悬停时出现，覆盖在时间上方 */}
      <div className="absolute inset-0 flex items-center justify-center gap-1.5 opacity-0 group-hover/offset:opacity-100 transition-opacity">
        <button
          onClick={startEdit}
          className="p-2 rounded-md bg-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors"
          title="编辑"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(record.id)}
          className="p-2 rounded-md bg-white/10 text-white/70 hover:bg-[#E50914]/20 hover:text-[#E50914] transition-colors"
          title="删除"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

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

  // Find unique seasons
  const availableSeasons = Array.from(new Set(allEpisodes.map(ep => ep.season))).sort((a, b) => a - b);
  const [activeSeason, setActiveSeason] = useState<number>(availableSeasons.length > 0 ? availableSeasons[0] : 1);

  const episodeOffsetMap = new Map<string, OffsetRecord>();
  episodeOffsets.forEach(eo => {
    const key = `S${String(eo.season).padStart(2, '0')}E${String(eo.episode).padStart(2, '0')}`;
    episodeOffsetMap.set(key, eo);
  });

  const globalOffset = globalOffsetRecord?.offsetInSeconds ?? null;

  const handleSave = async (record: OffsetRecord, newOffset: number) => {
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
    router.refresh();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/offsets?id=${id}`, { method: 'DELETE' });
    router.refresh();
  };

  const displayedEpisodes = allEpisodes.filter(ep => ep.season === activeSeason);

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
        <div className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${globalOffsetRecord ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white/5 border-white/5 border-dashed opacity-60'}`}>
          <div>
            <div className={`font-semibold text-sm ${globalOffsetRecord ? 'text-white/90' : 'text-white/70'}`}>全局时间差</div>
            <div className={`text-xs mt-1 ${globalOffsetRecord ? 'text-white/50' : 'text-white/40'}`}>
              {globalOffsetRecord ? '默认应用于未单独配置的集数' : '暂未配置全局偏移'}
            </div>
          </div>
          {globalOffsetRecord ? (
            <OffsetActions record={globalOffsetRecord} onSave={handleSave} onDelete={handleDelete} />
          ) : (
            <div className="font-mono text-white/30 bg-white/5 px-3 py-1.5 rounded-md font-bold">--:--</div>
          )}
        </div>
      </div>

      {/* 剧集列表 - 可滚动区域 */}
      {allEpisodes.length > 0 && (
        <div className="flex-1 overflow-y-hidden flex flex-col px-8 pb-8">
          <Separator className="bg-white/10 mb-4 shrink-0" />
          
          {/* Season Switcher */}
          {availableSeasons.length > 1 && (
            <div className="flex gap-2 mb-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0 pb-1">
              {availableSeasons.map(seasonNum => (
                <button
                  key={seasonNum}
                  onClick={() => setActiveSeason(seasonNum)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                    activeSeason === seasonNum
                      ? "bg-white/20 text-white"
                      : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80"
                  }`}
                >
                  第 {seasonNum} 季
                </button>
              ))}
            </div>
          )}

          {/* Episode List */}
          <div className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-2">
            {displayedEpisodes.map(ep => {
              const epRecord = episodeOffsetMap.get(ep.key);
              const hasCustom = !!epRecord;
              return (
                <div key={ep.key} className="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono text-white/30 shrink-0 w-16">{ep.key}</span>
                    <span className="text-sm text-white/70 truncate">{ep.name}</span>
                  </div>
                  {hasCustom ? (
                    <OffsetActions record={epRecord} onSave={handleSave} onDelete={handleDelete} />
                  ) : globalOffset !== null ? (
                    <div className="font-mono text-xs text-white/20 px-2.5 py-1 rounded shrink-0 ml-3">
                      继承全局
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
