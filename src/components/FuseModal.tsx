import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Plus,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FuseMember, FuseMode, FuseProfile } from '../types';

interface FuseModalProps {
  open: boolean;
  editingFuse: FuseProfile | null;
  onClose: () => void;
  onOpenKeys: () => void;
}

export const FuseModal: React.FC<FuseModalProps> = ({
  open,
  editingFuse,
  onClose,
  onOpenKeys,
}) => {
  const { apiKeys, fuses, addFuse, updateFuse, setActiveFuse } = useAppStore();
  const chatKeys = apiKeys.filter((k) => k.category === 'chat');

  const [name, setName] = useState('');
  const [mode, setMode] = useState<FuseMode>('synthesize');
  const [members, setMembers] = useState<FuseMember[]>([]);
  const [synthesizerMemberId, setSynthesizerMemberId] = useState<string>('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingFuse) {
      setName(editingFuse.name);
      setMode(editingFuse.mode);
      setMembers(editingFuse.members);
      setSynthesizerMemberId(
        editingFuse.synthesizerMemberId || editingFuse.members[0]?.id || '',
      );
    } else {
      setName(`Fuse ${fuses.length + 1}`);
      setMode('synthesize');
      const initialMembers: FuseMember[] = chatKeys.slice(0, 2).map((k, idx) => ({
        id: `m-${Date.now()}-${idx}`,
        keyId: k.id,
        model: k.defaultModel,
      }));
      setMembers(initialMembers);
      setSynthesizerMemberId(initialMembers[0]?.id || '');
    }
  }, [open, editingFuse]);

  if (!open) return null;

  const handleAddMember = (keyId?: string) => {
    const targetKey = (keyId ? chatKeys.find((k) => k.id === keyId) : chatKeys[0]) || chatKeys[0];
    if (!targetKey) return;
    const newMem: FuseMember = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      keyId: targetKey.id,
      model: targetKey.defaultModel,
    };
    setMembers((prev) => {
      const next = [...prev, newMem];
      if (!synthesizerMemberId) setSynthesizerMemberId(newMem.id);
      return next;
    });
  };

  const handleChangeMemberKey = (memberId: string, newKeyId: string) => {
    const keyObj = chatKeys.find((k) => k.id === newKeyId);
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? { ...m, keyId: newKeyId, model: keyObj?.defaultModel || m.model }
          : m,
      ),
    );
  };

  const handleChangeMemberModel = (memberId: string, newModel: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, model: newModel } : m)),
    );
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= members.length) return;
    const copy = [...members];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setMembers(copy);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (members.length < 2) {
      setError('Birleştirme (Fuse) için en az 2 model eklemelisin.');
      return;
    }
    const cleanName = name.trim() || `Fuse ${fuses.length + 1}`;
    const validSynth = members.some((m) => m.id === synthesizerMemberId)
      ? synthesizerMemberId
      : members[0].id;

    if (editingFuse) {
      updateFuse(editingFuse.id, {
        name: cleanName,
        mode,
        members,
        synthesizerMemberId: validSynth,
      });
      setActiveFuse(editingFuse.id);
    } else {
      addFuse({
        name: cleanName,
        mode,
        members,
        synthesizerMemberId: validSynth,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-surface-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Zap className="h-5 w-5 text-amber-400" />
          <h2 className="text-base font-semibold text-zinc-100">
            {editingFuse ? 'Fuse Düzenle' : 'Yeni Model Fuse Oluştur'}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-full bg-surface-800 p-2 text-zinc-300 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatKeys.length === 0 ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 space-y-3">
            <p>Fuse oluşturmak için önce en az 1 (tercihen 2+) Sohbet API keyi eklemelisin.</p>
            <button
              onClick={() => {
                onClose();
                onOpenKeys();
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              API Key Kasasını Aç
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4 pb-8">
            <div className="rounded-2xl border border-zinc-800 bg-surface-900 p-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Fuse Adı (istediğin ismi ver)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Fuse 1, Süper Kod Fuse, Hızlı Konsey..."
                  className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2.5 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-zinc-400">Birleştirme Modu</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'synthesize', title: 'Sentez', desc: 'Hepsi -> Tek En İyi' },
                      { id: 'parallel', title: 'Yan Yana', desc: 'Tüm Yanıtlar' },
                      { id: 'pipeline', title: 'Zincir', desc: '1 -> 2 -> 3 Sıralı' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`rounded-xl border p-2 text-left ${
                        mode === opt.id
                          ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                          : 'border-zinc-800 bg-surface-950 text-zinc-400'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.title}</div>
                      <div className="text-[10px] opacity-80">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick-add from different APIs */}
            <div className="rounded-2xl border border-zinc-800 bg-surface-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <Layers className="h-4 w-4 text-amber-400" />
                  Fuselenecek Modeller ({members.length})
                </span>
                <button
                  type="button"
                  onClick={() => handleAddMember()}
                  className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" /> Model Ekle
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {chatKeys.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => handleAddMember(k.id)}
                    className="shrink-0 rounded-full border border-zinc-700 bg-surface-950 px-2.5 py-1 text-[11px] text-zinc-300 active:scale-95"
                  >
                    + {k.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {members.map((m, idx) => {
                  const selectedKey = chatKeys.find((k) => k.id === m.keyId) || chatKeys[0];
                  const modelOptions = Array.from(
                    new Set([
                      m.model,
                      selectedKey?.defaultModel || '',
                      ...(selectedKey?.availableModels || []),
                    ]),
                  ).filter(Boolean);

                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-zinc-800 bg-surface-950 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span className="font-semibold text-amber-300">Model #{idx + 1}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-zinc-400 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={idx === members.length - 1}
                            className="rounded p-1 text-zinc-400 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMembers((prev) => prev.filter((item) => item.id !== m.id))
                            }
                            className="rounded p-1 text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          value={m.keyId}
                          onChange={(e) => handleChangeMemberKey(m.id, e.target.value)}
                          className="rounded-lg border border-zinc-700 bg-surface-900 px-2.5 py-2 text-xs text-zinc-100"
                        >
                          {chatKeys.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.label} ({k.provider})
                            </option>
                          ))}
                        </select>

                        <select
                          value={m.model}
                          onChange={(e) => handleChangeMemberModel(m.id, e.target.value)}
                          className="rounded-lg border border-zinc-700 bg-surface-900 px-2.5 py-2 text-xs text-zinc-100"
                        >
                          {modelOptions.map((mod) => (
                            <option key={mod} value={mod}>
                              {mod}
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        value={m.model}
                        onChange={(e) => handleChangeMemberModel(m.id, e.target.value)}
                        placeholder="Veya özel model ID yaz..."
                        className="w-full rounded-lg border border-zinc-800 bg-surface-900 px-2.5 py-1.5 text-[11px] text-zinc-300"
                      />
                    </div>
                  );
                })}
              </div>

              {mode === 'synthesize' && members.length >= 2 && (
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Birleştirici (Hakem) Model
                  </label>
                  <select
                    value={synthesizerMemberId}
                    onChange={(e) => setSynthesizerMemberId(e.target.value)}
                    className="w-full rounded-xl border border-zinc-700 bg-surface-950 px-3 py-2 text-xs text-zinc-100"
                  >
                    {members.map((m, idx) => {
                      const k = chatKeys.find((ck) => ck.id === m.keyId);
                      return (
                        <option key={m.id} value={m.id}>
                          #{idx + 1} · {m.model} ({k?.label || 'API'})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 py-3 text-sm font-semibold text-white active:scale-[0.99]"
            >
              <Zap className="h-4 w-4" />
              {editingFuse ? 'Fuse Güncelle & Kullan' : 'Fuse Oluştur & Kullan'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
