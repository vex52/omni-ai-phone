import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Play,
  X,
} from 'lucide-react';

interface CodeBlockCardProps {
  language?: string;
  code: string;
}

const LANG_EXT_MAP: Record<string, string> = {
  javascript: 'js',
  js: 'js',
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  jsx: 'jsx',
  python: 'py',
  py: 'py',
  html: 'html',
  htm: 'html',
  css: 'css',
  json: 'json',
  bash: 'sh',
  sh: 'sh',
  shell: 'sh',
  kotlin: 'kt',
  kt: 'kt',
  java: 'java',
  cpp: 'cpp',
  c: 'c',
  rust: 'rs',
  rs: 'rs',
  go: 'go',
  sql: 'sql',
  yaml: 'yml',
  yml: 'yml',
  xml: 'xml',
  svg: 'svg',
  dart: 'dart',
  php: 'php',
  ruby: 'rb',
  swift: 'swift',
  markdown: 'md',
  md: 'md',
};

export function getExtensionForLanguage(lang?: string): string {
  if (!lang) return 'txt';
  return LANG_EXT_MAP[lang.toLowerCase()] || 'txt';
}

export const CodeBlockCard: React.FC<CodeBlockCardProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const lines = code.replace(/\n$/, '').split('\n');
  const isLong = lines.length > 24;
  const visibleCode = isLong && !expanded ? lines.slice(0, 18).join('\n') : code.replace(/\n$/, '');
  const langLabel = (language || 'kod').toLowerCase();
  const canPreview = ['html', 'htm', 'svg'].includes(langLabel);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = () => {
    const ext = getExtensionForLanguage(language);
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omniai-kod.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="my-2.5 overflow-hidden rounded-2xl border border-zinc-700/80 bg-[#0d1117] shadow-lg">
        {/* Code Bubble Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 bg-[#161b22] px-3 py-2">
          <div className="flex items-center gap-2">
            <Code2 className="h-3.5 w-3.5 text-indigo-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-200">
              {langLabel}
            </span>
            <span className="text-[10px] text-zinc-500">{lines.length} satır</span>
          </div>

          <div className="flex items-center gap-1.5">
            {canPreview && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-300 active:scale-95"
              >
                <Play className="h-3 w-3" /> Çalıştır
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 active:scale-95"
              title="Dosya olarak indir"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Kopyala
                </>
              )}
            </button>
          </div>
        </div>

        {/* Code Body */}
        <div className="overflow-x-auto p-3">
          <pre className="!m-0 !bg-transparent !p-0 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{visibleCode}</code>
          </pre>
        </div>

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-center gap-1 border-t border-zinc-800 bg-[#161b22]/70 py-1.5 text-[11px] font-medium text-indigo-300"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Daralt
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Tümünü Göster (+{lines.length - 18} satır)
              </>
            )}
          </button>
        )}
      </div>

      {/* Live HTML/SVG Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-surface-950">
          <div className="flex items-center justify-between border-b border-zinc-800 bg-surface-900 px-4 py-3">
            <span className="text-sm font-semibold text-zinc-100">Canlı Kod Önizleme</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-full bg-surface-800 p-2 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <iframe
            title="OmniAI Kod Önizleme"
            sandbox="allow-scripts"
            srcDoc={code}
            className="flex-1 w-full bg-white"
          />
        </div>
      )}
    </>
  );
};
