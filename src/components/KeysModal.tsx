import React, { useState } from 'react';
import {
  Check,
  Film,
  KeyRound,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  CHAT_PROVIDER_PRESETS,
  VIDEO_PROVIDER_PRESETS,
  detectProviderFromKey,
  fetchProviderModels,
} from '../services/providers';
import { useAppStore } from '../store/useAppStore';
import { ApiKeyProfile, ChatProviderKind, VideoProviderKind } from '../types';

interface KeysModalProps {
  open: boolean;
  onClose: () => void;
}

export const KeysModal: React.FC<KeysModalProps> = ({ open, onClose }) => {
  const {
    apiKeys,
    activeChatKeyId,
    activeVideoKeyId,
    activeWhisperKeyId,
    addApiKey,
    updateApiKey,
    deleteApiKey,
    setActiveChatKey,
    setActiveVideoKey,
    setActiveWhisperKey,
  } = useAppStore();

  const [category, setCategory] = useState<'chat' | 'video'>('chat');
  const [provider, setProvider] = useState<ChatProviderKind | VideoProviderKind>('gemini');
  const [label, setLabel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState(CHAT_PROVIDER_PRESETS.gemini.defaultBaseUrl);
  const [defaultModel, setDefaultModel] = useState(CHAT_PROVIDER_PRESETS.gemini.defaultModel);
  const [customHeadersText, setCustomHeadersText] = useState('');
  const [pollUrlTemplate, setPollUrlTemplate] = useState('');
  const [resultJsonPath, setResultJsonPath] = useState('video_url');
  const [detectedNote, setDetectedNote] = useState('');
  const [fetchingId, setFetchingId] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState('');

  if (!open) return null;

  const presets = category === 'chat' ? CHAT_PROVIDER_PRESETS : VIDEO_PROVIDER_PRESETS;

  const handleSelectCategory = (nextCat: 'chat' | 'video') => {
    setCategory(nextCat);
    const firstKey = nextCat === 'chat' ? 'gemini' : 'gemini_veo';
    setProvider(firstKey);
    const p =
      nextCat === 'chat'
        ? CHAT_PROVIDER_PRESETS[firstKey as ChatProviderKind]
        : VIDEO_PROVIDER_PRESETS[firstKey as VideoProviderKind];
    setBaseUrl(p.defaultBaseUrl);
    setDefaultModel(p.defaultModel);
  };

  const handleSelectProvider = (nextProv: ChatProviderKind | VideoProviderKind) => {
    setProvider(nextProv);
    const p =
      category === 'chat'
        ? CHAT_PROVIDER_PRESETS[nextProv as ChatProviderKind]
        : VIDEO_PROVIDER_PRESETS[nextProv as VideoProviderKind];
    if (p) {
      setBaseUrl(p.defaultBaseUrl);
      setDefaultModel(p.defaultModel);
    }
  };

  const handleKeyChange = (val: string) => {
    setApiKey(val);
    const detected = detectProviderFromKey(val);
    if (detected) {
      setDetectedNote(`Algılandı: ${detected.label}`);
      if (category === 'chat' && detected.category === 'chat') {
        handleSelectProvider(detected.provider);
      } else if (category === 'video' && detected.provider === 'gemini') {
        handleSelectProvider('gemini_veo');
      } else if (category === 'video' && detected.provider === 'openai') {
        handleSelectProvider('openai_sora');
      } else if (category === 'video' && detected.category === 'video') {
        handleSelectProvider(detected.provider);
      }
    } else {
      setDetectedNote('');
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = (presets as Record<string, typeof CHAT_PROVIDER_PRESETS.gemini>)[provider];
    if (preset?.requiresKey && !apiKey.trim()) return;

    let customHeaders: Record<string, string> | undefined;
    if (customHeadersText.trim()) {
      try {
        customHeaders = JSON.parse(customHeadersText) as Record<string, string>;
      } catch {
        setFetchError('Özel header JSON formatı geçersiz.');
        return;
      }
    }

    const newId = addApiKey({
      label: label.trim() || preset?.name || provider,
      apiKey: apiKey.trim(),
      provider,
      category,
      baseUrl: baseUrl.trim() || preset?.defaultBaseUrl || '',
      defaultModel: defaultModel.trim() || preset?.defaultModel || '',
      availableModels: preset?.suggestedModels || [defaultModel.trim()],
      customHeaders,
      ...(provider === 'custom_video'
        ? {
            customVideoConfig: {
              pollUrlTemplate: pollUrlTemplate.trim() || undefined,
              resultJsonPath: resultJsonPath.trim() || 'video_url',
            },
          }
        : {}),
    });

    if (category === 'chat') setActiveChatKey(newId);
    else setActiveVideoKey(newId);

    setLabel('');
    setApiKey('');
    setCustomHeadersText('');
    setDetectedNote('');
    setFetchError('');
  };

  const handleFetchModels = async (profile: ApiKeyProfile) => {
    setFetchingId(profile.id);
    setFetchError('');
    try {
      const models = await fetchProviderModels(profile);
      if (models.length) {
        updateApiKey(profile.id, {
          availableModels: models,
          defaultModel: models.includes(profile.defaultModel) ? profile.defaultModel : models[0],
        });
      }
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Modeller getirilemedi');
    } finally {
      setFetchingId(null);
    }
  };

  const activePreset = (presets as Record<string, typeof CHAT_PROVIDER_PRESETS.gemini>)[provider];

  const quickChatPicks: ChatProviderKind[] = [
    'opencode_zen',
    '9router_local',
    '9router_cloud',
    'nvidia',
    'openrouter',
    'gemini',
    'openai',
    'anthropic',
    'groq',
    'cerebras',
    'github_models',
    'chutes',
    'pollinations',
    'deepseek',
  ];

  const quickVideoPicks: VideoProviderKind[] = [
    'gemini_veo',
    'openai_sora',
    'fal',
    'runway',
    'luma',
    'kling',
    'pika',
    'minimax_hailuo',
    'seedance',
  ];

  const chatGroups: Array<{ label: string; group: 'router' | 'inference' | 'major' | 'local' }> = [
    { label: 'Router, Gateway & Ücretsiz Ağlar (OpenCode, 9Router...)', group: 'router' },
    { label: 'Hızlı GPU & Çıkarım (NVIDIA NIM, Groq, Cerebras...)', group: 'inference' },
    { label: 'Büyük Resmi Model Sağlayıcıları', group: 'major' },
    { label: 'Yerel & Özel Endpointler', group: 'local' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-indigo-400" />
          <h2 className="text-base font-semibold text-zinc-100">Evrensel API Key Kasası</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full bg-surface-800 p-2 text-zinc-300 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Add New Key Form */}
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-zinc-800 bg-surface-900 p-4 space-y-3"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleSelectCategory('chat')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                category === 'chat'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-surface-800 text-zinc-400'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" /> Sohbet / Çok Modlu ({Object.keys(CHAT_PROVIDER_PRESETS).length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectCategory('video')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                category === 'video'
                  ? 'bg-fuchsia-600 text-white'
                  : 'bg-surface-800 text-zinc-400'
              }`}
            >
              <Film className="h-3.5 w-3.5" /> Video API ({Object.keys(VIDEO_PROVIDER_PRESETS).length})
            </button>
          </div>

          {/* Quick-Pick Provider Chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(category === 'chat' ? quickChatPicks : quickVideoPicks).map((pid) => {
              const p = (presets as Record<string, typeof CHAT_PROVIDER_PRESETS.gemini>)[pid];
              if (!p) return null;
              const active = provider === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => handleSelectProvider(pid)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? category === 'video'
                        ? 'bg-fuchsia-600 text-white'
                        : 'bg-indigo-600 text-white'
                      : 'border border-zinc-700 bg-surface-950 text-zinc-300'
                  }`}
                >
                  {p.name.split(' (')[0]}
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">API Key (yapıştırınca otomatik tanır)</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => handleKeyChange(e.target.value)}
              placeholder={activePreset?.keyPlaceholder || 'API key yapıştır...'}
              className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            />
            {detectedNote && (
              <p className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                <Wand2 className="h-3 w-3" /> {detectedNote}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Sağlayıcı</label>
              <select
                value={provider}
                onChange={(e) =>
                  handleSelectProvider(e.target.value as ChatProviderKind | VideoProviderKind)
                }
                className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                {category === 'chat'
                  ? chatGroups.map((g) => (
                      <optgroup key={g.group} label={g.label}>
                        {Object.values(CHAT_PROVIDER_PRESETS)
                          .filter((p) => p.group === g.group)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </optgroup>
                    ))
                  : Object.values(VIDEO_PROVIDER_PRESETS).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Etiket (İsim)</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Örn: OpenCode / NVIDIA / 9Router"
                className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Base URL</label>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Varsayılan Model</label>
              <input
                type="text"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {activePreset?.notes && (
            <p className="rounded-xl bg-surface-950/70 px-3 py-2 text-[11px] text-zinc-400">
              {activePreset.notes}
            </p>
          )}

          {provider === 'custom_video' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={pollUrlTemplate}
                onChange={(e) => setPollUrlTemplate(e.target.value)}
                placeholder="Poll URL (ör. https://api.../jobs/{{id}})"
                className="rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-200"
              />
              <input
                type="text"
                value={resultJsonPath}
                onChange={(e) => setResultJsonPath(e.target.value)}
                placeholder="Video URL JSON yolu (ör. data.video_url)"
                className="rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-200"
              />
            </div>
          )}

          {(provider === 'custom_openai' || provider === 'custom_video') && (
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Özel HTTP Header (opsiyonel JSON)</label>
              <input
                type="text"
                value={customHeadersText}
                onChange={(e) => setCustomHeadersText(e.target.value)}
                placeholder='{"X-Custom-Auth": "token"}'
                className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-200"
              />
            </div>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" /> API Keyi Kaydet
          </button>
        </form>

        {fetchError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {fetchError}
          </div>
        )}

        {/* Saved Keys List */}
        <div className="space-y-3 pb-8">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Kayıtlı Anahtarlar ({apiKeys.length})
          </h3>
          {apiKeys.length === 0 && (
            <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
              Henüz API key eklemedin. Yukarıdan OpenAI, Gemini, Claude, OpenRouter, Ollama veya Video
              API anahtarını ekle.
            </p>
          )}
          {apiKeys.map((k) => {
            const isActive =
              k.category === 'chat' ? activeChatKeyId === k.id : activeVideoKeyId === k.id;
            const isWhisper = activeWhisperKeyId === k.id;
            return (
              <div
                key={k.id}
                className={`rounded-2xl border p-3.5 ${
                  isActive
                    ? 'border-indigo-500/60 bg-indigo-500/10'
                    : 'border-zinc-800 bg-surface-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-100">{k.label}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          k.category === 'video'
                            ? 'bg-fuchsia-500/20 text-fuchsia-300'
                            : 'bg-indigo-500/20 text-indigo-300'
                        }`}
                      >
                        {k.category === 'video' ? 'Video' : 'Sohbet'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {k.provider} · {k.defaultModel}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {k.apiKey ? `${k.apiKey.slice(0, 6)}••••${k.apiKey.slice(-4)}` : 'Key gereksiz'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        k.category === 'chat' ? setActiveChatKey(k.id) : setActiveVideoKey(k.id)
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'bg-surface-800 text-zinc-300'
                      }`}
                    >
                      {isActive ? (
                        <span className="flex items-center gap-1">
                          <Check className="h-3 w-3" /> Aktif
                        </span>
                      ) : (
                        'Seç'
                      )}
                    </button>
                    {k.category === 'chat' && (
                      <button
                        onClick={() => handleFetchModels(k)}
                        disabled={fetchingId === k.id}
                        title="Modelleri canlı getir"
                        className="rounded-lg bg-surface-800 p-1.5 text-zinc-300"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${fetchingId === k.id ? 'animate-spin' : ''}`}
                        />
                      </button>
                    )}
                    <button
                      onClick={() => deleteApiKey(k.id)}
                      className="rounded-lg bg-surface-800 p-1.5 text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Model switcher inside card */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <select
                    value={k.defaultModel}
                    onChange={(e) => {
                      updateApiKey(k.id, { defaultModel: e.target.value });
                      if (isActive) {
                        if (k.category === 'chat') setActiveChatKey(k.id, e.target.value);
                        else setActiveVideoKey(k.id, e.target.value);
                      }
                    }}
                    className="max-w-full flex-1 rounded-lg border border-zinc-700 bg-surface-950 px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    {Array.from(new Set([k.defaultModel, ...k.availableModels])).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  {(k.provider === 'openai' || k.provider === 'groq') && (
                    <button
                      type="button"
                      onClick={() => setActiveWhisperKey(isWhisper ? null : k.id)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-medium ${
                        isWhisper
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-surface-800 text-zinc-400'
                      }`}
                    >
                      {isWhisper ? 'Ses Çözücü: Açık' : 'Ses Çözücü Yap'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
