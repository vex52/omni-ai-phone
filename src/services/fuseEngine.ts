import {
  ApiKeyProfile,
  ChatMessage,
  FuseContribution,
  FuseProfile,
  ProcessedAttachment,
} from '../types';
import { SendChatOptions, sendChatCompletion } from './providers';

export interface FuseExecutionOptions {
  fuse: FuseProfile;
  apiKeys: ApiKeyProfile[];
  messages: ChatMessage[];
  systemPrompt: string;
  attachments?: ProcessedAttachment[];
  onProgress?: (statusText: string, contributions?: FuseContribution[]) => void;
  onToken?: (partialText: string) => void;
  signal?: AbortSignal;
  completionFn?: (opts: SendChatOptions) => Promise<string>;
}

export interface FuseExecutionResult {
  finalText: string;
  contributions: FuseContribution[];
}

interface ResolvedMember {
  memberId: string;
  profile: ApiKeyProfile;
  model: string;
}

function resolveMembers(fuse: FuseProfile, apiKeys: ApiKeyProfile[]): ResolvedMember[] {
  const keyMap = new Map(apiKeys.map((k) => [k.id, k]));
  const resolved: ResolvedMember[] = [];
  for (const m of fuse.members) {
    const profile = keyMap.get(m.keyId);
    if (profile) {
      resolved.push({
        memberId: m.id,
        profile,
        model: m.model.trim() || profile.defaultModel,
      });
    }
  }
  return resolved;
}

export async function executeFuseCompletion(
  opts: FuseExecutionOptions,
): Promise<FuseExecutionResult> {
  const {
    fuse,
    apiKeys,
    messages,
    systemPrompt,
    attachments = [],
    onProgress,
    onToken,
    signal,
    completionFn = sendChatCompletion,
  } = opts;

  const members = resolveMembers(fuse, apiKeys);
  if (members.length === 0) {
    throw new Error(
      `"${fuse.name}" içinde geçerli API key/model bulunamadı. Üç çizgi menüsünden Fuse ayarlarını düzenleyin.`,
    );
  }

  if (fuse.mode === 'pipeline') {
    const contributions: FuseContribution[] = [];
    let currentMessages = [...messages];
    let lastOutput = '';

    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const isFirst = i === 0;
      const isLast = i === members.length - 1;
      onProgress?.(
        `${fuse.name} · Adım ${i + 1}/${members.length}: ${m.model} çalışıyor...`,
        [...contributions],
      );

      try {
        if (!isFirst) {
          const lastUserMsg = [...messages].reverse().find((msg) => msg.role === 'user');
          const pipelinePrompt = [
            `Kullanıcının asıl isteği:\n${lastUserMsg?.content || '(Dosya analizi)'}`,
            `Önceki modelin (${contributions[contributions.length - 1]?.model}) ürettiği çıktı:\n${lastOutput}`,
            isLast
              ? 'Yukarıdaki taslağı/analizi geliştir, hataları düzelt ve kullanıcıya nihai en kaliteli yanıtı ver.'
              : 'Yukarıdaki çıktıyı incele, eksiklerini tamamla ve bir sonraki aşama için daha güçlü hale getir.',
          ].join('\n\n---\n\n');

          currentMessages = [
            ...messages.slice(0, -1),
            {
              id: `pipe-${i}`,
              role: 'user',
              content: pipelinePrompt,
              createdAt: Date.now(),
            },
          ];
        }

        const out = await completionFn({
          profile: m.profile,
          model: m.model,
          messages: currentMessages,
          systemPrompt,
          attachments: isFirst ? attachments : [],
          signal,
          onToken: isLast ? onToken : undefined,
        });
        lastOutput = out;
        contributions.push({
          memberId: m.memberId,
          providerLabel: m.profile.label,
          model: m.model,
          content: out,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
        contributions.push({
          memberId: m.memberId,
          providerLabel: m.profile.label,
          model: m.model,
          content: '',
          error: msg,
        });
        if (isFirst && members.length === 1) throw err;
      }
    }

    if (!lastOutput) {
      throw new Error('Fuse zincirindeki hiçbir model yanıt üretemedi.');
    }
    return { finalText: lastOutput, contributions };
  }

  // Parallel or Synthesize mode: run all members concurrently
  onProgress?.(`${fuse.name} · ${members.length} model paralel çalıştırılıyor...`);

  const settled = await Promise.all(
    members.map(async (m): Promise<FuseContribution> => {
      try {
        const out = await completionFn({
          profile: m.profile,
          model: m.model,
          messages,
          systemPrompt,
          attachments,
          signal,
        });
        return {
          memberId: m.memberId,
          providerLabel: m.profile.label,
          model: m.model,
          content: out,
        };
      } catch (err) {
        return {
          memberId: m.memberId,
          providerLabel: m.profile.label,
          model: m.model,
          content: '',
          error: err instanceof Error ? err.message : 'Model yanıt vermedi',
        };
      }
    }),
  );

  const succeeded = settled.filter((c) => !c.error && c.content.trim());
  if (succeeded.length === 0) {
    const errors = settled.map((s) => `${s.model}: ${s.error}`).join(' | ');
    throw new Error(`Fuse modellerinin tümü başarısız oldu: ${errors}`);
  }

  if (fuse.mode === 'parallel' || succeeded.length === 1) {
    const formatted = settled
      .map((c) =>
        c.error
          ? `### ⚠️ ${c.model} (${c.providerLabel})\nHata: ${c.error}`
          : `### ⚡ ${c.model} (${c.providerLabel})\n${c.content}`,
      )
      .join('\n\n---\n\n');
    const finalText = succeeded.length === 1 && fuse.mode === 'synthesize' ? succeeded[0].content : formatted;
    onToken?.(finalText);
    return { finalText, contributions: settled };
  }

  // Synthesize mode: fuse all valid model responses using the synthesizer member
  const synthMember =
    members.find((m) => m.memberId === fuse.synthesizerMemberId) ||
    members.find((m) => succeeded.some((s) => s.memberId === m.memberId)) ||
    members[0];

  onProgress?.(
    `${fuse.name} · Yanıtlar ${synthMember.model} ile birleştiriliyor...`,
    settled,
  );

  const lastUserPrompt = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const synthesisPrompt = [
    `Kullanıcının sorusu/isteği:\n${lastUserPrompt}`,
    `Aşağıda ${succeeded.length} farklı yapay zeka modelinin ürettiği yanıtlar verilmiştir. Görevin: tüm modellerin en doğru, en faydalı ve en güçlü noktalarını tek bir tutarlı, net ve eksiksiz final yanıtta birleştirmek. Çelişki varsa en mantıklı ve doğrulanabilir olanı seç. "Model 1 şöyle dedi" gibi gereksiz meta anlatım yapma, doğrudan birleştirilmiş en iyi cevabı ver.`,
    ...succeeded.map(
      (c, idx) => `--- [Model ${idx + 1}: ${c.model} (${c.providerLabel})] ---\n${c.content}`,
    ),
  ].join('\n\n');

  const finalText = await completionFn({
    profile: synthMember.profile,
    model: synthMember.model,
    messages: [
      {
        id: `synth-${Date.now()}`,
        role: 'user',
        content: synthesisPrompt,
        createdAt: Date.now(),
      },
    ],
    systemPrompt,
    attachments: [],
    signal,
    onToken,
  });

  return { finalText, contributions: settled };
}
