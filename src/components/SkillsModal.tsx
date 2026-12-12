import React, { useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  exportSkillToZip,
  importSkillFromSingleFile,
  importSkillsFromZip,
} from '../services/skillEngine';
import { useAppStore } from '../store/useAppStore';

interface SkillsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({ open, onClose }) => {
  const { skills, addSkills, toggleSkill, deleteSkill } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  if (!open) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('');
    try {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const imported = await importSkillsFromZip(file);
        addSkills(imported);
        setStatusMsg(`${imported.length} skill ZIP içinden başarıyla eklendi!`);
      } else {
        const imported = await importSkillFromSingleFile(file);
        addSkills([imported]);
        setStatusMsg(`"${imported.name}" skilli eklendi!`);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Skill içe aktarılamadı');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) return;
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'skill';
    const trig = trigger.trim() ? (trigger.startsWith('/') ? trigger.trim() : `/${trigger.trim()}`) : `/${slug}`;
    addSkills([
      {
        id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}`,
        slug,
        name: name.trim(),
        description: description.trim() || 'Özel kullanıcı skilli',
        instructions: instructions.trim(),
        triggers: [trig],
        enabled: true,
        source: 'manual',
        resources: [],
        createdAt: Date.now(),
      },
    ]);
    setName('');
    setTrigger('');
    setDescription('');
    setInstructions('');
    setShowCreate(false);
    setStatusMsg('Yeni skill eklendi!');
  };

  const handleExport = async (skillId: string) => {
    const sk = skills.find((s) => s.id === skillId);
    if (!sk) return;
    const blob = await exportSkillToZip(sk);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sk.slug}-skill.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-surface-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h2 className="text-base font-semibold text-zinc-100">Skill Merkezi</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full bg-surface-800 p-2 text-zinc-300 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-500/40 bg-indigo-600/20 py-3 px-3 text-xs font-semibold text-indigo-200 active:scale-95"
          >
            <FileArchive className="h-4 w-4" /> ZIP / MD Import
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-surface-850 py-3 px-3 text-xs font-semibold text-zinc-200 active:scale-95"
          >
            <Plus className="h-4 w-4" /> Hızlı Oluştur
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,.md,.json,application/zip,text/markdown,application/json"
          className="hidden"
          onChange={handleImport}
        />

        {statusMsg && (
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">
            {statusMsg}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreateManual}
            className="rounded-2xl border border-zinc-800 bg-surface-900 p-4 space-y-2.5"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Skill Adı (ör. Sosyal Medya Editörü)"
              className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-sm text-zinc-100"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder="Komut (ör. /reels)"
                className="rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-100"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Kısa açıklama"
                className="rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-100"
              />
            </div>
            <textarea
              rows={4}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Yapay zekanın uyması gereken talimatlar..."
              className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-sm text-zinc-100"
              required
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white"
            >
              Skilli Kaydet
            </button>
          </form>
        )}

        <div className="space-y-2.5 pb-8">
          {skills.map((sk) => (
            <div
              key={sk.id}
              className={`rounded-2xl border p-3.5 ${
                sk.enabled
                  ? 'border-indigo-500/40 bg-surface-900'
                  : 'border-zinc-800 bg-surface-900/50 opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-zinc-100">{sk.name}</span>
                    <span className="rounded bg-surface-800 px-1.5 py-0.5 text-[10px] text-indigo-300">
                      {sk.triggers[0] || `/${sk.slug}`}
                    </span>
                    <span className="rounded bg-surface-800 px-1.5 py-0.5 text-[10px] uppercase text-zinc-400">
                      {sk.source}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{sk.description}</p>
                  {sk.resources.length > 0 && (
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {sk.resources.length} ek dosya içeriyor
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleSkill(sk.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      sk.enabled ? 'bg-indigo-600 text-white' : 'bg-surface-800 text-zinc-400'
                    }`}
                  >
                    {sk.enabled ? 'Açık' : 'Kapalı'}
                  </button>
                  <button
                    onClick={() => handleExport(sk.id)}
                    title="ZIP olarak indir"
                    className="rounded-lg bg-surface-800 p-1.5 text-zinc-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteSkill(sk.id)}
                    className="rounded-lg bg-surface-800 p-1.5 text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
