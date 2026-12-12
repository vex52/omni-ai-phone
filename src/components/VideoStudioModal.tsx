import React, { useRef, useState } from 'react';
import { Download, Film, Image as ImageIcon, Loader2, Sparkles, X } from 'lucide-react';
import { generateVideo } from '../services/videoGen';
import { processAnyFile } from '../services/fileProcessor';
import { useAppStore } from '../store/useAppStore';

interface VideoStudioModalProps {
  open: boolean;
  onClose: () => void;
  onInsertVideoIntoChat?: (prompt: string, videoUrl: string, model: string, provider: string) => void;
}

export const VideoStudioModal: React.FC<VideoStudioModalProps> = ({
  open,
  onClose,
  onInsertVideoIntoChat,
}) => {
  const {
    apiKeys,
    activeVideoKeyId,
    activeVideoModel,
    setActiveVideoKey,
    videoJobs,
    addVideoJob,
    updateVideoJob,
  } = useAppStore();

  const videoKeys = apiKeys.filter((k) => k.category === 'video');
  const activeKey = videoKeys.find((k) => k.id === activeVideoKeyId) || videoKeys[0] || null;

  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1'>('9:16');
  const [durationSec, setDurationSec] = useState(5);
  const [refImage, setRefImage] = useState<{ base64: string; mime: string; name: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const imgRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleRefImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const processed = await processAnyFile(f);
    if (processed.base64Data) {
      setRefImage({ base64: processed.base64Data, mime: processed.mimeType, name: f.name });
    }
    e.target.value = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeKey || !prompt.trim()) return;
    setGenerating(true);
    setErrorMsg('');
    setStatusText('Başlatılıyor...');

    const model = activeVideoModel || activeKey.defaultModel;
    const tempId = `vid-${Date.now()}`;
    addVideoJob({
      jobId: tempId,
      provider: activeKey.provider as never,
      model,
      prompt: prompt.trim(),
      status: 'processing',
      progressText: 'Video üretiliyor...',
      aspectRatio,
      durationSec,
      createdAt: Date.now(),
    });

    try {
      const result = await generateVideo({
        profile: activeKey,
        model,
        prompt: prompt.trim(),
        aspectRatio,
        durationSec,
        imageBase64: refImage?.base64,
        imageMimeType: refImage?.mime,
        onProgress: (txt) => {
          setStatusText(txt);
          updateVideoJob(tempId, { progressText: txt });
        },
      });
      updateVideoJob(tempId, {
        status: 'completed',
        videoUrl: result.videoUrl,
        progressText: 'Hazır',
      });
      if (result.videoUrl && onInsertVideoIntoChat) {
        onInsertVideoIntoChat(prompt.trim(), result.videoUrl, model, activeKey.provider);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video üretilemedi';
      setErrorMsg(msg);
      updateVideoJob(tempId, { status: 'failed', error: msg });
    } finally {
      setGenerating(false);
      setStatusText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Film className="h-5 w-5 text-fuchsia-400" />
          <h2 className="text-base font-semibold text-zinc-100">Video Üretim Stüdyosu</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full bg-surface-800 p-2 text-zinc-300 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!activeKey ? (
          <div className="rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 p-4 text-sm text-fuchsia-200">
            Video üretmek için önce <strong>API Key Kasası</strong> içinden <em>Video Üretim API</em>{' '}
            ekle (Google Veo, OpenAI Sora, Runway, Luma, fal.ai, Replicate, Kling veya Özel Video API).
          </div>
        ) : (
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl border border-zinc-800 bg-surface-900 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Video API Sağlayıcı</label>
                <select
                  value={activeKey.id}
                  onChange={(e) => setActiveVideoKey(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-100"
                >
                  {videoKeys.map((vk) => (
                    <option key={vk.id} value={vk.id}>
                      {vk.label} ({vk.provider})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Video Modeli</label>
                <input
                  type="text"
                  value={activeVideoModel || activeKey.defaultModel}
                  onChange={(e) => setActiveVideoKey(activeKey.id, e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-100"
                />
              </div>
            </div>

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Oluşturulacak videoyu tarif et (ör. Yağmurlu siberpunk İstanbul sokaklarında yürüyen neon robot, sinematik 4K...)"
              className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-fuchsia-500 focus:outline-none"
              required
            />

            <div className="flex flex-wrap items-center gap-2">
              {(['9:16', '16:9', '1:1'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAspectRatio(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    aspectRatio === r
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-surface-800 text-zinc-300'
                  }`}
                >
                  {r}
                </button>
              ))}
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="rounded-lg border border-zinc-700 bg-surface-950 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                <option value={4}>4 sn</option>
                <option value={5}>5 sn</option>
                <option value={8}>8 sn</option>
                <option value={10}>10 sn</option>
              </select>

              <button
                type="button"
                onClick={() => imgRef.current?.click()}
                className="ml-auto flex items-center gap-1.5 rounded-lg bg-surface-800 px-3 py-1.5 text-xs text-zinc-200"
              >
                <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
                {refImage ? refImage.name.slice(0, 14) : 'Görselden Video'}
              </button>
              <input
                ref={imgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleRefImage}
              />
            </div>

            {refImage && (
              <div className="flex items-center justify-between rounded-xl bg-surface-850 px-3 py-1.5 text-xs text-zinc-300">
                <span>Referans görsel eklendi: {refImage.name}</span>
                <button type="button" onClick={() => setRefImage(null)} className="text-rose-400">
                  Kaldır
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {statusText || 'Üretiliyor...'}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Video Oluştur
                </>
              )}
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 pb-8">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Üretilen Videolar ({videoJobs.length})
          </h3>
          {videoJobs.map((job) => (
            <div key={job.jobId} className="rounded-2xl border border-zinc-800 bg-surface-900 p-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  {job.provider} · {job.model}
                </span>
                <span
                  className={
                    job.status === 'completed'
                      ? 'text-emerald-400'
                      : job.status === 'failed'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                  }
                >
                  {job.status === 'completed'
                    ? 'Tamamlandı'
                    : job.status === 'failed'
                      ? 'Hata'
                      : job.progressText || 'İşleniyor'}
                </span>
              </div>
              <p className="mt-1 text-sm text-zinc-200">{job.prompt}</p>
              {job.error && <p className="mt-1 text-xs text-rose-400">{job.error}</p>}
              {job.videoUrl && (
                <div className="mt-2.5 space-y-2">
                  <video
                    src={job.videoUrl}
                    controls
                    playsInline
                    className="max-h-72 w-full rounded-xl bg-black"
                  />
                  <a
                    href={job.videoUrl}
                    download={`omniai-${job.jobId}.mp4`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface-800 px-3 py-1.5 text-xs font-medium text-zinc-200"
                  >
                    <Download className="h-3.5 w-3.5" /> MP4 İndir
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
