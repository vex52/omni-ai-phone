import React from 'react';
import {
  Film,
  KeyRound,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface SidebarDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenKeys: () => void;
  onOpenSkills: () => void;
  onOpenVideo: () => void;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  open,
  onClose,
  onOpenKeys,
  onOpenSkills,
  onOpenVideo,
}) => {
  const {
    conversations,
    activeConversationId,
    createConversation,
    selectConversation,
    deleteConversation,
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
