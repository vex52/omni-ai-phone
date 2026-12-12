import React, { useRef, useState } from 'react';
import {
  FileArchive,
  FileText,
  Film,
  Image as ImageIcon,
  Mic,
  Music,
  Square,
  Sparkles,
  X,
} from 'lucide-react';

interface PlusSheetProps {
  open: boolean;
  onClose: () => void;
  onPickFiles: (files: FileList) => void;
  onImportSkillFile: (file: File) => void;
  onOpenVideoStudio: () => void;
}

export const PlusSheet: React.FC<PlusSheetProps> = ({
  open,
  onClose,
  onPickFiles,
  onImportSkillFile,
  onOpenVideoStudio,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const anyFileInputRef = useRef<HTMLInputElement>(null);
  const skillZipInputRef = useRef<HTMLInputElement>(null);

  const [recording, setRecording] = useState(false);
  const [recError, setRecError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onPickFiles(e.target.files);
      e.target.value = '';
      onClose();
    }
  };

  const handleSkillChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportSkillFile(file);
      e.target.value = '';
      onClose();
    }
  };

  const toggleVoiceRecording = async () => {
    setRecError('');
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = recorder.mimeType || 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        const file = new File([blob], `ses-kaydi-${Date.now()}.${ext}`, { type: mime });
        const dt = new DataTransfer();
        dt.items.add(file);
        onPickFiles(dt.files);
        onClose();
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setRecError('Mikrofon izni alınamadı veya cihazda desteklenmiyor.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border-t border-zinc-800 bg-surface-900 p-5 pb-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-zinc-700" />
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-zinc-100">Ekle & İçe Aktar</h3>
          <button
            onClick={onClose}
            className="rounded-full bg-surface-800 p-2 text-zinc-400 active:scale-95"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => imageInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-surface-850 p-3.5 text-center active:scale-95"
          >
            <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-400">
              <ImageIcon className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-zinc-200">Fotoğraf</span>
          </button>

          <button
            onClick={() => videoInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-surface-850 p-3.5 text-center active:scale-95"
          >
            <div className="rounded-xl bg-purple-500/15 p-2.5 text-purple-400">
              <Film className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-zinc-200">Video (MP4)</span>
          </button>

          <button
            onClick={() => audioInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-surface-850 p-3.5 text-center active:scale-95"
          >
            <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
              <Music className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-zinc-200">Ses (MP3)</span>
          </button>

          <button
            onClick={() => anyFileInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-surface-850 p-3.5 text-center active:scale-95"
          >
            <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
              <FileText className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-zinc-200">Her Dosya</span>
          </button>

          <button
            onClick={toggleVoiceRecording}
            className={`flex flex-col items-center gap-2 rounded-2xl border p-3.5 text-center active:scale-95 ${
              recording
                ? 'border-red-500/60 bg-red-500/15'
                : 'border-zinc-800 bg-surface-850'
            }`}
          >
            <div
              className={`rounded-xl p-2.5 ${
                recording ? 'bg-red-500 text-white animate-pulse' : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {recording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </div>
            <span className="text-xs font-medium text-zinc-200">
              {recording ? 'Kaydı Bitir' : 'Ses Kaydet'}
            </span>
          </button>

          <button
            onClick={() => {
              onClose();
              onOpenVideoStudio();
            }}
            className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-800 bg-surface-850 p-3.5 text-center active:scale-95"
          >
            <div className="rounded-xl bg-fuchsia-500/15 p-2.5 text-fuchsia-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xs font-medium text-zinc-200">Video Üret</span>
          </button>
        </div>

        {/* Dedicated Skill ZIP Import button inside + menu */}
        <button
          onClick={() => skillZipInputRef.current?.click()}
          className="mt-3 flex w-full items-center justify-between rounded-2xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-3.5 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-500/25 p-2.5 text-indigo-300">
              <FileArchive className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-indigo-100">Skill Import (ZIP / MD / JSON)</div>
              <div className="text-xs text-indigo-300/80">
                Telefonundan skill .zip dosyasını seç ve anında ekle
              </div>
            </div>
          </div>
          <span className="rounded-lg bg-indigo-500 px-2.5 py-1 text-xs font-semibold text-white">
            Seç
          </span>
        </button>

        {recError && <p className="mt-2 text-xs text-rose-400">{recError}</p>}

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*,.mp4,.mov,.webm,.mkv,.avi,.3gp,.m4v"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac,.opus"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={anyFileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={skillZipInputRef}
          type="file"
          accept=".zip,.md,.json,application/zip,text/markdown,application/json"
          className="hidden"
          onChange={handleSkillChange}
        />
      </div>
    </div>
  );
};
