import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Copy,
  FileArchive,
  FileText,
  Film,
  KeyRound,
  Loader2,
  Menu,
  Music,
  Plus,
  Send,
  Sparkles,
  Square,
  X,
  Zap,
} from 'lucide-react';
import { processAnyFile } from '../services/fileProcessor';
import { executeFuseCompletion } from '../services/fuseEngine';
import { sendChatCompletion } from '../services/providers';
import {
  buildSystemPromptWithSkills,
  importSkillFromSingleFile,
  importSkillsFromZip,
} from '../services/skillEngine';
import { generateVideo } from '../services/videoGen';
import { useAppStore } from '../store/useAppStore';
import { ChatMessage, ProcessedAttachment } from '../types';
import { PlusSheet } from './PlusSheet';
import { CodeBlockCard } from './CodeBlockCard';

interface ChatViewProps {
  onOpenDrawer: () => void;
  onOpenKeys: () => void;
  onOpenSkills: () => void;
  onOpenVideo: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  onOpenDrawer,
  onOpenKeys,
  onOpenSkills,
  onOpenVideo,
}) => {
  const {
    apiKeys,
    activeChatKeyId,
    activeChatModel,
    activeVideoKeyId,
    activeVideoModel,
    activeWhisperKeyId,
    setActiveChatKey,
    fuses,
    activeFuseId,
    setActiveFuse,
    conversations,
    activeConversationId,
    addMessage,
    updateMessage,
    skills,
    addSkills,
    globalSystemPrompt,
    addVideoJob,
    updateVideoJob,
  } = useAppStore();

  const chatKeys = apiKeys.filter((k) => k.category === 'chat');
  const activeChatKey = chatKeys.find((k) => k.id === activeChatKeyId) || chatKeys[0] || null;
  const activeFuse = fuses.find((f) => f.id === activeFuseId) || null;
  const videoKeys = apiKeys.filter((k) => k.category === 'video');
  const activeVideoKey = videoKeys.find((k) => k.id === activeVideoKeyId) || videoKeys[0] || null;
  const whisperKey = apiKeys.find((k) => k.id === activeWhisperKeyId);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ProcessedAttachment[]>([]);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, sending]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3500);
  };

  const handlePickFiles = async (fileList: FileList) => {
    setProcessingFiles(true);
    try {
      const processed: ProcessedAttachment[] = [];
      for (const file of Array.from(fileList)) {
        const item = await processAnyFile(file, { whisperProfile: whisperKey });
        processed.push(item);
      }
      setAttachments((prev) => [...prev, ...processed]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Dosya işlenemedi');
    } finally {
      setProcessingFiles(false);
    }
  };

  const handleImportSkillFile = async (file: File) => {
    try {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const imported = await importSkillsFromZip(file);
        addSkills(imported);
        showToast(`${imported.length} skill ZIP içinden eklendi!`);
      } else {
        const imported = await importSkillFromSingleFile(file);
        addSkills([imported]);
        showToast(`"${imported.name}" skilli eklendi!`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Skill yüklenemedi');
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || sending) return;

    // Handle /video command directly in chat
    if (trimmed.toLowerCase().startsWith('/video ')) {
      const prompt = trimmed.slice(7).trim();
      if (!activeVideoKey) {
        showToast('Video üretmek için API Key Kasasından Video API ekleyin.');
        onOpenKeys();
        return;
      }
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };
      const botId = `a-${Date.now() + 1}`;
      const model = activeVideoModel || activeVideoKey.defaultModel;
      const jobId = `vid-${Date.now()}`;
      addMessage(activeConv.id, userMsg);
      addMessage(activeConv.id, {
        id: botId,
        role: 'assistant',
        content: `Video oluşturuluyor: "${prompt}"`,
        modelUsed: model,
        providerUsed: activeVideoKey.provider,
        videoResult: {
          jobId,
          provider: activeVideoKey.provider as never,
          model,
          prompt,
          status: 'processing',
          progressText: 'Başlatılıyor...',
          createdAt: Date.now(),
        },
        createdAt: Date.now(),
      });
      addVideoJob({
        jobId,
        provider: activeVideoKey.provider as never,
        model,
        prompt,
        status: 'processing',
        progressText: 'Başlatılıyor...',
        createdAt: Date.now(),
      });
      setInput('');
      setSending(true);
      const ac = new AbortController();
      abortRef.current = ac;
      try {
        const imgAtt = attachments.find((a) => a.kind === 'image' && a.base64Data);
        setAttachments([]);
        const res = await generateVideo({
          profile: activeVideoKey,
          model,
          prompt,
          imageBase64: imgAtt?.base64Data,
          imageMimeType: imgAtt?.mimeType,
          signal: ac.signal,
          onProgress: (txt) => {
            updateVideoJob(jobId, { progressText: txt });
            updateMessage(activeConv.id, botId, {
              videoResult: {
                jobId,
                provider: activeVideoKey.provider as never,
                model,
                prompt,
                status: 'processing',
                progressText: txt,
                createdAt: Date.now(),
              },
            });
          },
        });
        updateVideoJob(jobId, { status: 'completed', videoUrl: res.videoUrl });
        updateMessage(activeConv.id, botId, {
          content: `Video hazır (${model})`,
          videoResult: res,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Video hatası';
        updateVideoJob(jobId, { status: 'failed', error: msg });
        updateMessage(activeConv.id, botId, {
          content: `Video oluşturulamadı: ${msg}`,
          isError: true,
          videoResult: undefined,
        });
      } finally {
        setSending(false);
        abortRef.current = null;
      }
      return;
    }

    if (!activeFuse && !activeChatKey) {
      showToast('Devam etmek için önce bir API Key veya Fuse ekle.');
      onOpenKeys();
      return;
    }

    const currentAttachments = [...attachments];
    const model = activeFuse
      ? `${activeFuse.name} (${activeFuse.members.length} model)`
      : activeChatModel || activeChatKey!.defaultModel;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed || `${currentAttachments.length} dosya gönderildi`,
      attachments: currentAttachments.map(({ rawFile: _rf, ...rest }) => rest),
      createdAt: Date.now(),
    };
    const botId = `a-${Date.now() + 1}`;
    const historyPlusUser = [...activeConv.messages, userMsg];

    addMessage(activeConv.id, userMsg);
    addMessage(activeConv.id, {
      id: botId,
      role: 'assistant',
      content: '',
      fuseName: activeFuse?.name,
      modelUsed: model,
      providerUsed: activeFuse ? 'fuse' : activeChatKey?.provider,
      createdAt: Date.now(),
    });

    setInput('');
    setAttachments([]);
    setSending(true);

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const fullSystemPrompt = buildSystemPromptWithSkills(globalSystemPrompt, skills, trimmed);
      if (activeFuse) {
        const result = await executeFuseCompletion({
          fuse: activeFuse,
          apiKeys,
          messages: historyPlusUser,
          systemPrompt: fullSystemPrompt,
          attachments: currentAttachments,
          signal: ac.signal,
          onProgress: (statusTxt, contribs) => {
            updateMessage(activeConv.id, botId, {
              content: `*${statusTxt}*`,
              ...(contribs ? { fuseContributions: contribs } : {}),
            });
          },
          onToken: (partial) => {
            updateMessage(activeConv.id, botId, { content: partial });
          },
        });
        updateMessage(activeConv.id, botId, {
          content: result.finalText || '(Boş yanıt)',
          fuseContributions: result.contributions,
        });
      } else {
        const reply = await sendChatCompletion({
          profile: activeChatKey!,
          model,
          messages: historyPlusUser,
          systemPrompt: fullSystemPrompt,
          attachments: currentAttachments,
          signal: ac.signal,
          onToken: (partial) => {
            updateMessage(activeConv.id, botId, { content: partial });
          },
        });
        updateMessage(activeConv.id, botId, { content: reply || '(Boş yanıt)' });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
      updateMessage(activeConv.id, botId, {
        content: `Hata: ${msg}`,
        isError: true,
      });
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  };

  const enabledSkills = skills.filter((s) => s.enabled);
  const showSlashPopup = input.startsWith('/') && !input.includes(' ');
  const slashItems = [
    { trigger: '/video', label: 'Video Oluştur (Veo/Sora/Runway/Kling...)' },
    ...enabledSkills.map((s) => ({
      trigger: s.triggers[0] || `/${s.slug}`,
      label: s.name,
    })),
  ].filter((item) => item.trigger.toLowerCase().includes(input.toLowerCase()));

  const copyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="flex h-full flex-col bg-surface-950 text-zinc-100">
      {/* Top Mobile Header */}
      <header className="flex items-center justify-between border-b border-zinc-800/80 bg-surface-900/80 px-3 py-2.5 backdrop-blur-md">
        <button
          onClick={onOpenDrawer}
          className="rounded-xl p-2 text-zinc-300 active:bg-surface-800"
          aria-label="Menü"
        >
          <Menu className="h-5 w-5" />
        </button>

        {chatKeys.length > 0 || fuses.length > 0 ? (
          <div
            className={`flex max-w-[55vw] items-center gap-1 rounded-full border px-2.5 py-1 ${
              activeFuse
                ? 'border-amber-500/50 bg-amber-500/15'
                : 'border-zinc-800 bg-surface-850'
            }`}
          >
            {activeFuse && <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
            <select
              value={activeFuse ? `fuse:${activeFuse.id}` : activeChatKey?.id || ''}
              onChange={(e) => {
                const val = e.target.value;
                if (val.startsWith('fuse:')) {
                  setActiveFuse(val.slice(5));
                } else {
                  setActiveChatKey(val);
                }
              }}
              className="max-w-[140px] truncate bg-transparent text-xs font-medium text-zinc-100 focus:outline-none"
            >
              {fuses.length > 0 && (
                <optgroup label="⚡ Fuse (Birleşik Modeller)" className="bg-surface-900">
                  {fuses.map((f) => (
                    <option key={f.id} value={`fuse:${f.id}`} className="bg-surface-900">
                      ⚡ {f.name} ({f.members.length} model)
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Tekil API Keyler" className="bg-surface-900">
                {chatKeys.map((k) => (
                  <option key={k.id} value={k.id} className="bg-surface-900">
                    {k.label} · {k.defaultModel}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        ) : (
          <button
            onClick={onOpenKeys}
            className="flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300"
          >
            <KeyRound className="h-3.5 w-3.5" /> API Key Ekle
          </button>
        )}

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenVideo}
            className="rounded-xl p-2 text-fuchsia-400 active:bg-surface-800"
            title="Video Üretim Stüdyosu"
          >
            <Film className="h-5 w-5" />
          </button>
          <button
            onClick={onOpenSkills}
            className="relative rounded-xl p-2 text-amber-400 active:bg-surface-800"
            title="Skilller"
          >
            <Sparkles className="h-5 w-5" />
            {enabledSkills.length > 0 && (
              <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white">
                {enabledSkills.length}
              </span>
            )}
          </button>
          <button
            onClick={onOpenKeys}
            className="rounded-xl p-2 text-indigo-400 active:bg-surface-800"
            title="API Key Kasası"
          >
            <KeyRound className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="mx-3 mt-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-center text-xs font-medium text-indigo-200">
          {toast}
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {activeConv.messages.length === 0 && (
          <div className="mx-auto mt-8 max-w-md space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg">
              <Sparkles className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-100">OmniAI Hazır</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Her API keyi bağla, MP4/MP3/PDF/Word/ZIP dosyaları gönder, video üret ve tek
                tıkla skill ZIP ekle.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-left">
              <button
                onClick={onOpenKeys}
                className="rounded-2xl border border-zinc-800 bg-surface-900 p-3 active:scale-95"
              >
                <KeyRound className="mb-1.5 h-4 w-4 text-indigo-400" />
                <div className="text-xs font-semibold text-zinc-200">1. API Key Ekle</div>
                <div className="text-[11px] text-zinc-500">Gemini, OpenAI, Claude, Custom...</div>
              </button>
              <button
                onClick={() => setPlusOpen(true)}
                className="rounded-2xl border border-zinc-800 bg-surface-900 p-3 active:scale-95"
              >
                <Plus className="mb-1.5 h-4 w-4 text-emerald-400" />
                <div className="text-xs font-semibold text-zinc-200">2. + ile Dosya / Skill</div>
                <div className="text-[11px] text-zinc-500">MP4, MP3, PDF & Skill ZIP</div>
              </button>
              <button
                onClick={onOpenVideo}
                className="rounded-2xl border border-zinc-800 bg-surface-900 p-3 active:scale-95"
              >
                <Film className="mb-1.5 h-4 w-4 text-fuchsia-400" />
                <div className="text-xs font-semibold text-zinc-200">3. Video Üret</div>
                <div className="text-[11px] text-zinc-500">Veo, Sora, Runway, Luma, Kling</div>
              </button>
              <button
                onClick={onOpenSkills}
                className="rounded-2xl border border-zinc-800 bg-surface-900 p-3 active:scale-95"
              >
                <FileArchive className="mb-1.5 h-4 w-4 text-amber-400" />
                <div className="text-xs font-semibold text-zinc-200">4. Skill ZIP Ekle</div>
                <div className="text-[11px] text-zinc-500">SKILL.md paketlerini yükle</div>
              </button>
            </div>
          </div>
        )}

        {activeConv.messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  isUser
                    ? 'bg-indigo-600 text-white'
                    : msg.isError
                      ? 'border border-rose-500/40 bg-rose-500/10 text-rose-200'
                      : 'border border-zinc-800 bg-surface-900 text-zinc-100'
                }`}
              >
                {/* Attachments inside bubble */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2 space-y-2">
                    {msg.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="overflow-hidden rounded-xl bg-black/25 p-1.5 text-xs"
                      >
                        {att.kind === 'image' && att.previewUrl && (
                          <img
                            src={att.previewUrl}
                            alt={att.name}
                            className="max-h-56 rounded-lg object-contain"
                          />
                        )}
                        {att.kind === 'video' && att.previewUrl && (
                          <video
                            src={att.previewUrl}
                            controls
                            playsInline
                            className="max-h-56 w-full rounded-lg"
                          />
                        )}
                        {att.kind === 'audio' && att.previewUrl && (
                          <audio src={att.previewUrl} controls className="w-full" />
                        )}
                        <div className="mt-1 flex items-center gap-1.5 px-1 text-[11px] opacity-85">
                          <FileText className="h-3 w-3 shrink-0" />
                          <span className="truncate">{att.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Video Generation Result Card */}
                {msg.videoResult && (
                  <div className="mb-2 space-y-2 rounded-xl bg-surface-950 p-2.5">
                    <div className="flex items-center justify-between text-xs text-fuchsia-300">
                      <span>{msg.videoResult.model}</span>
                      <span>{msg.videoResult.progressText || msg.videoResult.status}</span>
                    </div>
                    {msg.videoResult.status === 'processing' && (
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <Loader2 className="h-4 w-4 animate-spin text-fuchsia-400" />
                        Video oluşturuluyor...
                      </div>
                    )}
                    {msg.videoResult.videoUrl && (
                      <video
                        src={msg.videoResult.videoUrl}
                        controls
                        playsInline
                        className="max-h-72 w-full rounded-lg bg-black"
                      />
                    )}
                  </div>
                )}

                {/* Message Text */}
                {msg.content ? (
                  <div className="prose prose-invert prose-sm max-w-none break-words">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        pre: ({ children }) => <>{children}</>,
                        code: ({ className, children, ...props }) => {
                          const match = /language-([\w-]+)/.exec(className || '');
                          const raw = String(children).replace(/\n$/, '');
                          const isBlock = Boolean(match) || raw.includes('\n');
                          if (isBlock) {
                            return <CodeBlockCard language={match?.[1]} code={raw} />;
                          }
                          return (
                            <code
                              {...props}
                              className="rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono text-[12px] text-indigo-300"
                            >
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                )}

                {msg.fuseContributions && msg.fuseContributions.length > 0 && (
                  <details className="mt-2 rounded-xl border border-amber-500/25 bg-surface-950/70 p-2 text-xs">
                    <summary className="cursor-pointer font-medium text-amber-300">
                      ⚡ Model Katkıları ({msg.fuseContributions.length})
                    </summary>
                    <div className="mt-2 space-y-2 border-t border-zinc-800 pt-2">
                      {msg.fuseContributions.map((c) => (
                        <div key={c.memberId} className="rounded-lg bg-surface-900 p-2">
                          <div className="mb-1 text-[11px] font-semibold text-zinc-300">
                            {c.model} ({c.providerLabel})
                          </div>
                          {c.error ? (
                            <p className="text-[11px] text-rose-400">Hata: {c.error}</p>
                          ) : (
                            <p className="whitespace-pre-wrap text-[11px] text-zinc-400">
                              {c.content}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {!isUser && msg.content && (
                  <div className="mt-1.5 flex items-center justify-between border-t border-zinc-800/70 pt-1 text-[10px] text-zinc-500">
                    <span>{msg.fuseName ? `⚡ ${msg.fuseName}` : msg.modelUsed || ''}</span>
                    <button
                      onClick={() => copyMessage(msg.id, msg.content)}
                      className="flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === msg.id ? 'Kopyalandı' : 'Kopyala'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Pending Attachments Strip */}
      {(attachments.length > 0 || processingFiles) && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-zinc-800 bg-surface-900 px-3 py-2">
          {processingFiles && (
            <div className="flex items-center gap-1.5 rounded-xl bg-surface-800 px-3 py-1.5 text-xs text-indigo-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Dosya işleniyor...
            </div>
          )}
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-zinc-700 bg-surface-850 px-2.5 py-1.5 text-xs"
            >
              {att.kind === 'image' && att.previewUrl ? (
                <img src={att.previewUrl} alt="" className="h-6 w-6 rounded object-cover" />
              ) : att.kind === 'video' ? (
                <Film className="h-4 w-4 text-purple-400" />
              ) : att.kind === 'audio' ? (
                <Music className="h-4 w-4 text-emerald-400" />
              ) : (
                <FileText className="h-4 w-4 text-amber-400" />
              )}
              <span className="max-w-[110px] truncate text-zinc-200">{att.name}</span>
              <button
                onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                className="text-zinc-400 hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Slash Commands Popup */}
      {showSlashPopup && slashItems.length > 0 && (
        <div className="mx-3 mb-1 rounded-2xl border border-zinc-800 bg-surface-900 p-1.5 shadow-xl">
          {slashItems.map((item) => (
            <button
              key={item.trigger}
              onClick={() => setInput(`${item.trigger} `)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-surface-800"
            >
              <span className="font-semibold text-indigo-300">{item.trigger}</span>
              <span className="truncate text-zinc-400 ml-2">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom Composer Bar with + Button */}
      <div className="border-t border-zinc-800 bg-surface-900/95 px-3 py-2.5 pb-safe">
        <div className="flex items-end gap-2">
          <button
            onClick={() => setPlusOpen(true)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-800 text-zinc-200 active:scale-95"
            aria-label="Dosya veya Skill Ekle"
          >
            <Plus className="h-5 w-5" />
          </button>

          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Mesaj yaz, dosya ekle veya /komut..."
            className="max-h-32 min-h-[40px] flex-1 resize-none rounded-2xl border border-zinc-700/80 bg-surface-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />

          {sending ? (
            <button
              onClick={() => abortRef.current?.abort()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white active:scale-95"
              aria-label="Durdur"
            >
              <Square className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim() && attachments.length === 0}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white disabled:opacity-40 active:scale-95"
              aria-label="Gönder"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <PlusSheet
        open={plusOpen}
        onClose={() => setPlusOpen(false)}
        onPickFiles={handlePickFiles}
        onImportSkillFile={handleImportSkillFile}
        onOpenVideoStudio={onOpenVideo}
      />
    </div>
  );
};
