import JSZip from 'jszip';
import { ApiKeyProfile, AttachmentKind, ProcessedAttachment } from '../types';

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'ico', 'avif', 'heic', 'heif']);
const VIDEO_EXTS = new Set(['mp4', 'mov', 'webm', 'mkv', 'avi', '3gp', 'm4v', 'flv', 'wmv', 'mpeg', 'mpg']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'opus', 'wma', 'amr', 'aiff']);
const CODE_TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'json', 'jsonl', 'csv', 'tsv', 'xml', 'html', 'htm', 'css', 'scss', 'less',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py', 'java', 'kt', 'kts', 'swift', 'go', 'rs', 'c', 'cpp',
  'h', 'hpp', 'cs', 'php', 'rb', 'sh', 'bash', 'zsh', 'sql', 'yaml', 'yml', 'toml', 'ini', 'env',
  'log', 'srt', 'vtt', 'ass', 'gradle', 'properties', 'tex', 'r', 'dart', 'lua', 'pl', 'conf',
]);

export function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() || '' : '';
}

export function inferAttachmentKind(file: File): AttachmentKind {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (mime.startsWith('image/') || IMAGE_EXTS.has(ext)) return 'image';
  if (mime.startsWith('video/') || VIDEO_EXTS.has(ext)) return 'video';
  if (mime.startsWith('audio/') || AUDIO_EXTS.has(ext)) return 'audio';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (['docx', 'pptx', 'xlsx', 'xlsm', 'odt', 'rtf'].includes(ext)) return 'document';
  if (['zip', 'jar', 'apk', 'aab', 'epub'].includes(ext) || mime.includes('zip')) return 'archive';
  if (mime.startsWith('text/') || CODE_TEXT_EXTS.has(ext) || mime === 'application/json') return 'code';
  return 'binary';
}

export function inferSafeMimeType(file: File, kind: AttachmentKind): string {
  if (file.type) return file.type;
  const ext = getExtension(file.name);
  const map: Record<string, string> = {
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    webm: kind === 'audio' ? 'audio/webm' : 'video/webm',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo',
    '3gp': 'video/3gpp',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    ogg: 'audio/ogg',
    flac: 'audio/flac',
    aac: 'audio/aac',
    opus: 'audio/opus',
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    txt: 'text/plain',
    md: 'text/markdown',
    json: 'application/json',
    csv: 'text/csv',
  };
  return map[ext] || 'application/octet-stream';
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  return arrayBufferToBase64(buf);
}

async function normalizeImageForVision(
  file: File,
  mimeType: string,
): Promise<{ base64: string; mimeType: string; width?: number; height?: number; previewUrl: string }> {
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawUrl;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));
    const needsConvert = ['image/svg+xml', 'image/bmp', 'image/x-icon', 'image/heic', 'image/heif'].includes(
      mimeType,
    );

    if (scale < 1 || needsConvert || file.size > 3 * 1024 * 1024) {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outMime = mimeType === 'image/png' || needsConvert ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outMime, 0.88);
        return {
          base64: dataUrl.split(',')[1] || '',
          mimeType: outMime,
          width: img.width,
          height: img.height,
          previewUrl: dataUrl,
        };
      }
    }

    const base64 = await fileToBase64(file);
    return {
      base64,
      mimeType,
      width: img.width,
      height: img.height,
      previewUrl: `data:${mimeType};base64,${base64}`,
    };
  } catch {
    const base64 = await fileToBase64(file);
    return { base64, mimeType, previewUrl: rawUrl };
  }
}

async function extractVideoKeyframes(
  file: File,
  frameCount = 5,
): Promise<{
  frames: Array<{ timestampSec: number; base64: string; mimeType: string }>;
  durationSec?: number;
  width?: number;
  height?: number;
}> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('video metadata timeout')), 8000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error('video codec unsupported in webview'));
      };
      video.src = url;
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 360;
    const scale = Math.min(1, 768 / Math.max(vw, vh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    const frames: Array<{ timestampSec: number; base64: string; mimeType: string }> = [];

    if (ctx && duration > 0) {
      const count = duration < 2 ? 2 : frameCount;
      for (let i = 0; i < count; i++) {
        const ts = Math.min(duration - 0.05, (duration * (i + 0.5)) / count);
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 2500);
          video.onseeked = () => {
            clearTimeout(timer);
            resolve();
          };
          video.currentTime = Math.max(0, ts);
        });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        frames.push({
          timestampSec: Number(ts.toFixed(1)),
          base64: dataUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
        });
      }
    }

    return { frames, durationSec: duration || undefined, width: vw, height: vh };
  } catch {
    return { frames: [] };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readAudioDuration(file: File): Promise<number | undefined> {
  const url = URL.createObjectURL(file);
  const audio = document.createElement('audio');
  audio.preload = 'metadata';
  try {
    return await new Promise<number | undefined>((resolve) => {
      const timer = setTimeout(() => resolve(undefined), 4000);
      audio.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve(Number.isFinite(audio.duration) ? audio.duration : undefined);
      };
      audio.onerror = () => {
        clearTimeout(timer);
        resolve(undefined);
      };
      audio.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function stripXmlTags(xml: string, breakTags: string[] = ['</w:p>', '</a:p>', '</row>']): string {
  let out = xml;
  for (const tag of breakTags) {
    out = out.split(tag).join('\n');
  }
  return out
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractOfficeDocumentText(file: File): Promise<string> {
  const ext = getExtension(file.name);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  if (ext === 'docx') {
    const docXml = await zip.file('word/document.xml')?.async('string');
    if (docXml) return stripXmlTags(docXml, ['</w:p>', '</w:tr>']).slice(0, 50000);
  }

  if (ext === 'pptx') {
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const slides: string[] = [];
    for (const sName of slideFiles.slice(0, 50)) {
      const xml = await zip.file(sName)?.async('string');
      if (xml) {
        slides.push(`[${sName}]\n${stripXmlTags(xml, ['</a:p>'])}`);
      }
    }
    if (slides.length) return slides.join('\n\n').slice(0, 50000);
  }

  if (ext === 'xlsx' || ext === 'xlsm') {
    const sharedXml = await zip.file('xl/sharedStrings.xml')?.async('string');
    const sharedStrings: string[] = [];
    if (sharedXml) {
      const matches = sharedXml.match(/<si>[\s\S]*?<\/si>/g) || [];
      for (const m of matches) {
        sharedStrings.push(stripXmlTags(m, []));
      }
    }
    const sheetFiles = Object.keys(zip.files)
      .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const chunks: string[] = [];
    for (const sh of sheetFiles.slice(0, 10)) {
      const xml = await zip.file(sh)?.async('string');
      if (!xml) continue;
      chunks.push(`[${sh}]\n${stripXmlTags(xml, ['</row>'])}`);
    }
    const summary = sharedStrings.length
      ? `Paylaşılan Metinler:\n${sharedStrings.slice(0, 400).join(' | ')}\n\n`
      : '';
    return `${summary}${chunks.join('\n\n')}`.slice(0, 50000);
  }

  return (await file.text()).slice(0, 40000);
}

async function extractPdfText(file: File): Promise<{ text: string; pageCount?: number }> {
  try {
    const pdfjs = await import('pdfjs-dist');
    // Disable external worker requirement on Android WebView / Termux
    if (pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc = '';
    }
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data, useWorkerFetch: false, isEvalSupported: false }).promise;
    const pages: string[] = [];
    const maxPages = Math.min(doc.numPages, 40);
    for (let p = 1; p <= maxPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim();
      if (line) pages.push(`--- Sayfa ${p} ---\n${line}`);
    }
    return { text: pages.join('\n\n').slice(0, 50000), pageCount: doc.numPages };
  } catch {
    return {
      text: '[PDF metni yerel tarayıcıda çıkarılamadı; native PDF destekleyen modeller (Gemini / Claude) dosyayı doğrudan okuyabilir.]',
    };
  }
}

async function extractArchiveSummary(file: File): Promise<{ summary: string; fileList: string[] }> {
  try {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const entries = Object.values(zip.files).filter((f) => !f.dir);
    const fileList = entries.map((e) => e.name);
    const textSnippets: string[] = [];
    let budget = 35000;

    for (const entry of entries) {
      if (budget <= 0) break;
      const ext = getExtension(entry.name);
      if (CODE_TEXT_EXTS.has(ext) || entry.name.endsWith('SKILL.md')) {
        const txt = await entry.async('string');
        const sliced = txt.slice(0, Math.min(6000, budget));
        textSnippets.push(`=== ${entry.name} ===\n${sliced}`);
        budget -= sliced.length;
      }
    }
    const header = `Arşiv İçeriği (${fileList.length} dosya):\n${fileList.slice(0, 120).join('\n')}`;
    return {
      fileList,
      summary: textSnippets.length ? `${header}\n\n${textSnippets.join('\n\n')}` : header,
    };
  } catch {
    return { fileList: [], summary: '[Arşiv içeriği okunamadı]' };
  }
}

export async function transcribeAudioWithWhisper(
  file: File,
  whisperProfile: ApiKeyProfile,
): Promise<string> {
  const baseUrl = whisperProfile.baseUrl.replace(/\/+$/, '');
  const formData = new FormData();
  formData.append('file', file, file.name);
  const isGroq = whisperProfile.provider === 'groq';
  formData.append('model', isGroq ? 'whisper-large-v3' : 'whisper-1');

  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${whisperProfile.apiKey}`,
    },
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Ses çözümü başarısız (${res.status})`);
  }
  const json = (await res.json()) as { text?: string };
  return json.text || '';
}

export async function processAnyFile(
  file: File,
  options?: { whisperProfile?: ApiKeyProfile },
): Promise<ProcessedAttachment> {
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  const kind = inferAttachmentKind(file);
  const mimeType = inferSafeMimeType(file, kind);

  if (kind === 'image') {
    const normalized = await normalizeImageForVision(file, mimeType);
    return {
      id,
      name: file.name,
      mimeType: normalized.mimeType,
      size: file.size,
      kind,
      previewUrl: normalized.previewUrl,
      base64Data: normalized.base64,
      meta: { width: normalized.width, height: normalized.height },
      rawFile: file,
    };
  }

  if (kind === 'video') {
    const previewUrl = URL.createObjectURL(file);
    const extracted = await extractVideoKeyframes(file, 5);
    let base64Data: string | undefined;
    if (file.size <= 12 * 1024 * 1024) {
      base64Data = await fileToBase64(file);
    }
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      previewUrl,
      base64Data,
      videoFrames: extracted.frames,
      meta: {
        durationSec: extracted.durationSec,
        width: extracted.width,
        height: extracted.height,
        notes: extracted.frames.length
          ? `${extracted.frames.length} anahtar kare çıkarıldı (Gemini tam videoyu Files API ile doğrudan izleyebilir).`
          : 'Video karesi tarayıcıda çözülemedi; Gemini Files API ile doğrudan gönderilebilir.',
      },
      rawFile: file,
    };
  }

  if (kind === 'audio') {
    const previewUrl = URL.createObjectURL(file);
    const durationSec = await readAudioDuration(file);
    const base64Data = file.size <= 18 * 1024 * 1024 ? await fileToBase64(file) : undefined;
    let transcript: string | undefined;
    if (options?.whisperProfile?.apiKey) {
      try {
        transcript = await transcribeAudioWithWhisper(file, options.whisperProfile);
      } catch {
        // Silent fallback: native audio or metadata will still be attached
      }
    }
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      previewUrl,
      base64Data,
      transcript,
      meta: {
        durationSec,
        notes: transcript
          ? 'Whisper ile metne döküldü.'
          : 'Gemini veya GPT-4o Audio modelleri sesi doğrudan dinleyebilir.',
      },
      rawFile: file,
    };
  }

  if (kind === 'pdf') {
    const base64Data = file.size <= 20 * 1024 * 1024 ? await fileToBase64(file) : undefined;
    const { text, pageCount } = await extractPdfText(file);
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      base64Data,
      extractedText: text,
      meta: { pageCount },
      rawFile: file,
    };
  }

  if (kind === 'document') {
    const extractedText = await extractOfficeDocumentText(file);
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      extractedText,
      rawFile: file,
    };
  }

  if (kind === 'archive') {
    const { summary, fileList } = await extractArchiveSummary(file);
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      extractedText: summary,
      meta: { fileList },
      rawFile: file,
    };
  }

  if (kind === 'code') {
    const text = (await file.text()).slice(0, 60000);
    return {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind,
      extractedText: text,
      rawFile: file,
    };
  }

  // Fallback for any other binary format: inspect header bytes safely
  const headerSlice = new Uint8Array(await file.slice(0, 256).arrayBuffer());
  const hex = Array.from(headerSlice.slice(0, 48))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
  return {
    id,
    name: file.name,
    mimeType,
    size: file.size,
    kind: 'binary',
    extractedText: `[İkili/Özel Dosya: ${file.name} (${mimeType}, ${file.size} bayt)]\nİlk 48 bayt (HEX): ${hex}`,
    rawFile: file,
  };
}
