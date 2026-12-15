import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ApiKeyProfile,
  ChatMessage,
  Conversation,
  FuseProfile,
  Skill,
  VideoGenerationResult,
} from '../types';
import { DEFAULT_BUILTIN_SKILLS } from '../services/skillEngine';

interface AppState {
  apiKeys: ApiKeyProfile[];
  activeChatKeyId: string | null;
  activeChatModel: string;
  activeVideoKeyId: string | null;
  activeVideoModel: string;
  activeWhisperKeyId: string | null;

  conversations: Conversation[];
  activeConversationId: string;
  fuses: FuseProfile[];
  activeFuseId: string | null;
  skills: Skill[];
  videoJobs: VideoGenerationResult[];
  globalSystemPrompt: string;

  addApiKey: (profile: Omit<ApiKeyProfile, 'id' | 'createdAt'>) => string;
  updateApiKey: (id: string, patch: Partial<ApiKeyProfile>) => void;
  deleteApiKey: (id: string) => void;
  setActiveChatKey: (id: string, model?: string) => void;
  setActiveVideoKey: (id: string, model?: string) => void;
  setActiveWhisperKey: (id: string | null) => void;

  addFuse: (fuse: Omit<FuseProfile, 'id' | 'createdAt'>) => string;
  updateFuse: (id: string, patch: Partial<FuseProfile>) => void;
  deleteFuse: (id: string) => void;
  setActiveFuse: (id: string | null) => void;

  createConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  addMessage: (convId: string, message: ChatMessage) => void;
  updateMessage: (convId: string, msgId: string, patch: Partial<ChatMessage>) => void;

  addSkills: (newSkills: Skill[]) => void;
  toggleSkill: (id: string) => void;
  deleteSkill: (id: string) => void;
  updateSkill: (id: string, patch: Partial<Skill>) => void;

  addVideoJob: (job: VideoGenerationResult) => void;
  updateVideoJob: (jobId: string, patch: Partial<VideoGenerationResult>) => void;
  setGlobalSystemPrompt: (prompt: string) => void;
}

function createEmptyConversation(): Conversation {
  const now = Date.now();
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `conv-${now}`,
    title: 'Yeni Sohbet',
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

const initialConv = createEmptyConversation();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      apiKeys: [],
      activeChatKeyId: null,
      activeChatModel: '',
      activeVideoKeyId: null,
      activeVideoModel: '',
      activeWhisperKeyId: null,

      conversations: [initialConv],
      activeConversationId: initialConv.id,
      fuses: [],
      activeFuseId: null,
      skills: DEFAULT_BUILTIN_SKILLS,
      videoJobs: [],
      globalSystemPrompt:
        'Sen yardımsever, çok dilli ve çok modlu (metin, görsel, video, ses, belge) bir yapay zeka asistanısın. Kullanıcının dilinde net yanıt ver.',

      addApiKey: (profile) => {
        const id = crypto.randomUUID ? crypto.randomUUID() : `key-${Date.now()}`;
        const full: ApiKeyProfile = { ...profile, id, createdAt: Date.now() };
        set((state) => {
          const nextKeys = [...state.apiKeys, full];
          const patch: Partial<AppState> = { apiKeys: nextKeys };
          if (full.category === 'chat' && !state.activeChatKeyId) {
            patch.activeChatKeyId = id;
            patch.activeChatModel = full.defaultModel;
          }
          if (full.category === 'video' && !state.activeVideoKeyId) {
            patch.activeVideoKeyId = id;
            patch.activeVideoModel = full.defaultModel;
          }
          if ((full.provider === 'openai' || full.provider === 'groq') && !state.activeWhisperKeyId) {
            patch.activeWhisperKeyId = id;
          }
          return patch;
        });
        return id;
      },

      updateApiKey: (id, patch) =>
        set((state) => ({
          apiKeys: state.apiKeys.map((k) => (k.id === id ? { ...k, ...patch } : k)),
        })),

      deleteApiKey: (id) =>
        set((state) => {
          const remaining = state.apiKeys.filter((k) => k.id !== id);
          const nextChat =
            state.activeChatKeyId === id
              ? remaining.find((k) => k.category === 'chat') || null
              : remaining.find((k) => k.id === state.activeChatKeyId) || null;
          const nextVideo =
            state.activeVideoKeyId === id
              ? remaining.find((k) => k.category === 'video') || null
              : remaining.find((k) => k.id === state.activeVideoKeyId) || null;
          return {
            apiKeys: remaining,
            activeChatKeyId: nextChat?.id || null,
            activeChatModel: nextChat?.defaultModel || '',
            activeVideoKeyId: nextVideo?.id || null,
            activeVideoModel: nextVideo?.defaultModel || '',
            activeWhisperKeyId: state.activeWhisperKeyId === id ? null : state.activeWhisperKeyId,
          };
        }),

      setActiveChatKey: (id, model) => {
        const key = get().apiKeys.find((k) => k.id === id);
        set({
          activeChatKeyId: id,
          activeChatModel: model || key?.defaultModel || '',
          activeFuseId: null,
        });
      },

      setActiveVideoKey: (id, model) => {
        const key = get().apiKeys.find((k) => k.id === id);
        set({
          activeVideoKeyId: id,
          activeVideoModel: model || key?.defaultModel || '',
        });
      },

      setActiveWhisperKey: (id) => set({ activeWhisperKeyId: id }),

      addFuse: (fuse) => {
        const id = crypto.randomUUID ? crypto.randomUUID() : `fuse-${Date.now()}`;
        const count = get().fuses.length + 1;
        const full: FuseProfile = {
          ...fuse,
          name: fuse.name.trim() || `Fuse ${count}`,
          id,
          createdAt: Date.now(),
        };
        set((state) => ({
          fuses: [...state.fuses, full],
          activeFuseId: id,
        }));
        return id;
      },

      updateFuse: (id, patch) =>
        set((state) => ({
          fuses: state.fuses.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        })),

      deleteFuse: (id) =>
        set((state) => ({
          fuses: state.fuses.filter((f) => f.id !== id),
          activeFuseId: state.activeFuseId === id ? null : state.activeFuseId,
        })),

      setActiveFuse: (id) => set({ activeFuseId: id }),

      createConversation: () => {
        const conv = createEmptyConversation();
        set((state) => ({
          conversations: [conv, ...state.conversations],
          activeConversationId: conv.id,
        }));
        return conv.id;
      },

      selectConversation: (id) => set({ activeConversationId: id }),

      deleteConversation: (id) =>
        set((state) => {
          const filtered = state.conversations.filter((c) => c.id !== id);
          if (!filtered.length) {
            const fresh = createEmptyConversation();
            return { conversations: [fresh], activeConversationId: fresh.id };
          }
          return {
            conversations: filtered,
            activeConversationId:
              state.activeConversationId === id ? filtered[0].id : state.activeConversationId,
          };
        }),

      addMessage: (convId, message) =>
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== convId) return c;
            const shouldRename = c.messages.length === 0 && message.role === 'user' && message.content.trim();
            return {
              ...c,
              title: shouldRename ? message.content.trim().slice(0, 36) : c.title,
              messages: [...c.messages, message],
              updatedAt: Date.now(),
            };
          }),
        })),

      updateMessage: (convId, msgId, patch) =>
        set((state) => ({
          conversations: state.conversations.map((c) => {
            if (c.id !== convId) return c;
            return {
              ...c,
              messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
              updatedAt: Date.now(),
            };
          }),
        })),

      addSkills: (newSkills) =>
        set((state) => {
          const existingBySlug = new Map(state.skills.map((s) => [s.slug, s]));
          for (const sk of newSkills) {
            existingBySlug.set(sk.slug, sk);
          }
          return { skills: Array.from(existingBySlug.values()) };
        }),

      toggleSkill: (id) =>
        set((state) => ({
          skills: state.skills.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
        })),

      deleteSkill: (id) =>
        set((state) => ({
          skills: state.skills.filter((s) => s.id !== id),
        })),

      updateSkill: (id, patch) =>
        set((state) => ({
          skills: state.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        })),

      addVideoJob: (job) =>
        set((state) => ({
          videoJobs: [job, ...state.videoJobs].slice(0, 30),
        })),

      updateVideoJob: (jobId, patch) =>
        set((state) => ({
          videoJobs: state.videoJobs.map((j) => (j.jobId === jobId ? { ...j, ...patch } : j)),
        })),

      setGlobalSystemPrompt: (prompt) => set({ globalSystemPrompt: prompt }),
    }),
    {
      name: 'omniai-phone-storage-v1',
      partialize: (state) => ({
        ...state,
        // Strip large base64 & blob URLs from persisted message history so mobile storage never overflows
        conversations: state.conversations.slice(0, 40).map((c) => ({
          ...c,
          messages: c.messages.slice(-80).map((m) => ({
            ...m,
            attachments: m.attachments?.map((a) => ({
              ...a,
              base64Data: undefined,
              videoFrames: undefined,
              previewUrl: a.previewUrl?.startsWith('blob:') ? undefined : a.previewUrl?.slice(0, 50000),
            })),
          })),
        })),
        videoJobs: state.videoJobs.map((v) => ({
          ...v,
          videoUrl: v.videoUrl?.startsWith('blob:') ? undefined : v.videoUrl,
        })),
      }),
    },
  ),
);
