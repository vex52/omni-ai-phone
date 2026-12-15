import React from 'react';
import {
  Check,
  Film,
  KeyRound,
  MessageSquarePlus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FuseProfile } from '../types';

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenKeys: () => void;
  onOpenSkills: () => void;
  onOpenVideo: () => void;
  onCreateFuse: () => void;
  onEditFuse: (fuse: FuseProfile) => void;
}

const MODE_LABELS: Record<FuseProfile['mode'], string> = {
  synthesize: 'Sentez',
  parallel: 'Yan Yana',
  pipeline: 'Zincir',
};

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  open,
  onClose,
  onOpenKeys,
  onOpenSkills,
  onOpenVideo,
  onCreateFuse,
  onEditFuse,
}) => {
  const {
    conversations,
    activeConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
    fuses,
    activeFuseId,
    setActiveFuse,
    deleteFuse,
    globalSystemPrompt,
    setGlobalSystemPrompt,
  } = useAppStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="flex h-full w-80 max-w-[85vw] flex-col border-r border-zinc-800 bg-surface-900 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">OmniAI</h1>
            <p className="text-[11px] text-zinc-400">Mobil Evrensel Yapay Zeka</p>
          </div>
          <button onClick={onClose} className="rounded-full bg-surface-800 p-2 text-zinc-400">
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={() => {
            createConversation();
            onClose();
          }}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white active:scale-[0.99]"
        >
          <MessageSquarePlus className="h-4 w-4" /> Yeni Sohbet
        </button>

        <div className="mb-4 grid grid-cols-3 gap-1.5">
          <button
            onClick={() => {
              onClose();
              onOpenKeys();
            }}
            className="flex flex-col items-center gap-1 rounded-xl bg-surface-850 py-2 text-[11px] text-zinc-200"
          >
            <KeyRound className="h-4 w-4 text-indigo-400" /> Keyler
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenSkills();
            }}
            className="flex flex-col items-center gap-1 rounded-xl bg-surface-850 py-2 text-[11px] text-zinc-200"
          >
            <Sparkles className="h-4 w-4 text-amber-400" /> Skilller
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenVideo();
            }}
            className="flex flex-col items-center gap-1 rounded-xl bg-surface-850 py-2 text-[11px] text-zinc-200"
          >
            <Film className="h-4 w-4 text-fuchsia-400" /> Video
          </button>
        </div>

        {/* Fuse Models Section inside the 3-line Menu */}
        <div className="mb-4 rounded-2xl border border-amber-500/25 bg-surface-950/70 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Zap className="h-3.5 w-3.5" /> Fuse Modelleri ({fuses.length})
            </span>
            <button
              onClick={() => {
                onClose();
                onCreateFuse();
              }}
              className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1 text-[11px] font-semibold text-amber-200 active:scale-95"
            >
              <Plus className="h-3 w-3" /> Yeni Fuse
            </button>
          </div>

          {fuses.length === 0 ? (
            <button
              onClick={() => {
                onClose();
                onCreateFuse();
              }}
              className="w-full rounded-xl border border-dashed border-zinc-700 px-3 py-2 text-left text-[11px] text-zinc-400"
            >
              Farklı API&apos;lerdeki modelleri birleştirmek için ilk Fuse&apos;unu oluştur (Fuse 1).
            </button>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {fuses.map((f) => {
                const isActive = activeFuseId === f.id;
                return (
                  <div
                    key={f.id}
                    className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs ${
                      isActive
                        ? 'border border-amber-500/60 bg-amber-500/15 text-amber-100'
                        : 'bg-surface-900 text-zinc-300'
                    }`}
                  >
                    <button
                      onClick={() => {
                        setActiveFuse(isActive ? null : f.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5 truncate font-semibold">
                        {isActive && <Check className="h-3 w-3 shrink-0 text-amber-400" />}
                        <span className="truncate">{f.name}</span>
                      </div>
                      <div className="truncate text-[10px] text-zinc-400">
                        {f.members.length} model · {MODE_LABELS[f.mode]}
                      </div>
                    </button>
                    <div className="ml-1 flex items-center gap-0.5">
                      <button
                        onClick={() => {
                          onClose();
                          onEditFuse(f);
                        }}
                        className="rounded p-1 text-zinc-400 hover:text-zinc-200"
                        title="Fuse Düzenle"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => deleteFuse(f.id)}
                        className="rounded p-1 text-zinc-500 hover:text-rose-400"
                        title="Fuse Sil"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
          Sohbet Geçmişi
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto">
          {conversations.map((conv) => {
            const active = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${
                  active ? 'bg-surface-800 text-white' : 'text-zinc-400 hover:bg-surface-850'
                }`}
              >
                <button
                  onClick={() => {
                    selectConversation(conv.id);
                    onClose();
                  }}
                  className="flex-1 truncate text-left"
                >
                  {conv.title}
                </button>
                <button
                  onClick={() => deleteConversation(conv.id)}
                  className="ml-2 p-1 text-zinc-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-3 border-t border-zinc-800 pt-3">
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            Genel Sistem Talimatı
          </label>
          <textarea
            rows={2}
            value={globalSystemPrompt}
            onChange={(e) => setGlobalSystemPrompt(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-surface-950 p-2 text-xs text-zinc-300"
          />
        </div>
      </div>
    </div>
  );
};
