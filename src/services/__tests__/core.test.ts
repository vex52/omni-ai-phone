import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import {
  CHAT_PROVIDER_PRESETS,
  VIDEO_PROVIDER_PRESETS,
  detectProviderFromKey,
} from '../providers';
import { inferAttachmentKind, inferSafeMimeType } from '../fileProcessor';
import {
  buildSystemPromptWithSkills,
  exportSkillToZip,
  importSkillsFromZip,
  parseSkillMarkdown,
} from '../skillEngine';
import { executeFuseCompletion } from '../services/../fuseEngine';
import { getExtensionForLanguage } from '../../components/CodeBlockCard';
import { ApiKeyProfile, FuseProfile } from '../../types';

describe('detectProviderFromKey', () => {
  it('detects major chat and video API key prefixes', () => {
    expect(detectProviderFromKey('AIzaSyDemoKey123')?.provider).toBe('gemini');
    expect(detectProviderFromKey('nvapi-demo123')?.provider).toBe('nvidia');
    expect(detectProviderFromKey('sk-ant-api03-abc')?.provider).toBe('anthropic');
    expect(detectProviderFromKey('sk-or-v1-abc')?.provider).toBe('openrouter');
    expect(detectProviderFromKey('gsk_abc123')?.provider).toBe('groq');
    expect(detectProviderFromKey('csk-abc123')?.provider).toBe('cerebras');
    expect(detectProviderFromKey('fw_abc123')?.provider).toBe('fireworks');
    expect(detectProviderFromKey('cpk_abc123')?.provider).toBe('chutes');
    expect(detectProviderFromKey('ghp_abc123')?.provider).toBe('github_models');
    expect(detectProviderFromKey('github_pat_abc123')?.provider).toBe('github_models');
    expect(detectProviderFromKey('xai-abc123')?.provider).toBe('xai');
    expect(detectProviderFromKey('hf_abc123')?.provider).toBe('huggingface');
    expect(detectProviderFromKey('r8_abc123')?.provider).toBe('replicate');
    expect(detectProviderFromKey('fal_abc123')?.provider).toBe('fal');
    expect(detectProviderFromKey('sk-proj-abc123')?.provider).toBe('openai');
    expect(detectProviderFromKey('unknown-key')).toBeNull();
  });

  it('includes OpenCode Zen, 9Router, NVIDIA NIM, and expanded video presets', () => {
    expect(CHAT_PROVIDER_PRESETS.opencode_zen.defaultBaseUrl).toBe('https://opencode.ai/zen/v1');
    expect(CHAT_PROVIDER_PRESETS['9router_local'].defaultBaseUrl).toBe('http://127.0.0.1:20128/v1');
    expect(CHAT_PROVIDER_PRESETS['9router_cloud'].defaultBaseUrl).toBe('https://api.router9.com/v1');
    expect(CHAT_PROVIDER_PRESETS.nvidia.defaultBaseUrl).toBe('https://integrate.api.nvidia.com/v1');
    expect(Object.keys(CHAT_PROVIDER_PRESETS).length).toBeGreaterThanOrEqual(35);
    expect(VIDEO_PROVIDER_PRESETS.pika.defaultBaseUrl).toBe('https://api.dev.pika.art/v1/media');
    expect(VIDEO_PROVIDER_PRESETS.minimax_hailuo.defaultBaseUrl).toBe('https://api.minimax.io/v1');
    expect(VIDEO_PROVIDER_PRESETS.seedance.defaultBaseUrl).toContain('bytepluses.com');
  });
});

describe('fileProcessor classification', () => {
  it('classifies mp4, mp3, pdf, docx, zip, code, and unknown files', () => {
    const mk = (name: string, type = '') => new File(['data'], name, { type });
    expect(inferAttachmentKind(mk('clip.mp4'))).toBe('video');
    expect(inferAttachmentKind(mk('song.mp3'))).toBe('audio');
    expect(inferAttachmentKind(mk('voice.wav'))).toBe('audio');
    expect(inferAttachmentKind(mk('doc.pdf'))).toBe('pdf');
    expect(inferAttachmentKind(mk('report.docx'))).toBe('document');
    expect(inferAttachmentKind(mk('slides.pptx'))).toBe('document');
    expect(inferAttachmentKind(mk('sheet.xlsx'))).toBe('document');
    expect(inferAttachmentKind(mk('bundle.zip'))).toBe('archive');
    expect(inferAttachmentKind(mk('main.py'))).toBe('code');
    expect(inferAttachmentKind(mk('firmware.bin'))).toBe('binary');
    expect(inferSafeMimeType(mk('clip.mp4'), 'video')).toBe('video/mp4');
    expect(inferSafeMimeType(mk('song.mp3'), 'audio')).toBe('audio/mpeg');
  });
});

describe('skillEngine ZIP import & export', () => {
  it('parses SKILL.md frontmatter and instructions', () => {
    const parsed = parseSkillMarkdown(
      '---\nname: Çevirmen\ndescription: Metin çevirir\ntriggers: /cevir\n---\n\nDoğal Türkçe çeviri yap.',
    );
    expect(parsed.name).toBe('Çevirmen');
    expect(parsed.triggers).toEqual(['/cevir']);
    expect(parsed.instructions).toContain('Doğal Türkçe çeviri yap.');
  });

  it('imports skills and bundled resources from a .zip file and exports back cleanly', async () => {
    const zip = new JSZip();
    zip.file(
      'editor/SKILL.md',
      '---\nname: Reels Editörü\ndescription: Video kurgu yardımcısı\ntriggers: /reels\n---\n\nKısa video kesitleri öner.',
    );
    zip.file('editor/references/guide.md', '9:16 format kullan.');
    const blob = await zip.generateAsync({ type: 'blob' });
    const file = new File([blob], 'reels-skill.zip', { type: 'application/zip' });

    const skills = await importSkillsFromZip(file);
    expect(skills).toHaveLength(1);
    expect(skills[0].name).toBe('Reels Editörü');
    expect(skills[0].resources).toHaveLength(1);
    expect(skills[0].resources[0].path).toBe('references/guide.md');

    const prompt = buildSystemPromptWithSkills('Ana sistem.', skills, '/reels video yap');
    expect(prompt).toContain('Reels Editörü');
    expect(prompt).toContain('9:16 format kullan.');

    const exportedBlob = await exportSkillToZip(skills[0]);
    expect(exportedBlob.size).toBeGreaterThan(50);
  });
});

describe('fuseEngine & CodeBlockCard helpers', () => {
  const keys: ApiKeyProfile[] = [
    {
      id: 'k1',
      label: 'Gemini Key',
      apiKey: 'AIza1',
      provider: 'gemini',
      category: 'chat',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      defaultModel: 'gemini-2.5-flash',
      availableModels: ['gemini-2.5-flash'],
      createdAt: 1,
    },
    {
      id: 'k2',
      label: 'NVIDIA Key',
      apiKey: 'nvapi-1',
      provider: 'nvidia',
      category: 'chat',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      defaultModel: 'deepseek-ai/deepseek-r1',
      availableModels: ['deepseek-ai/deepseek-r1'],
      createdAt: 2,
    },
  ];

  const baseFuse: FuseProfile = {
    id: 'f1',
    name: 'Fuse 1',
    mode: 'synthesize',
    members: [
      { id: 'm1', keyId: 'k1', model: 'gemini-2.5-flash' },
      { id: 'm2', keyId: 'k2', model: 'deepseek-ai/deepseek-r1' },
    ],
    synthesizerMemberId: 'm1',
    createdAt: 1,
  };

  it('runs synthesize, parallel, and pipeline fuse modes cleanly', async () => {
    const synthRes = await executeFuseCompletion({
      fuse: baseFuse,
      apiKeys: keys,
      messages: [{ id: 'u1', role: 'user', content: 'Merhaba', createdAt: 1 }],
      systemPrompt: 'sys',
      completionFn: async ({ model, messages }) => {
        const last = messages[messages.length - 1]?.content || '';
        if (last.includes('birleştirmek')) return `SENTEZ:${model}`;
        return `CEVAP:${model}`;
      },
    });
    expect(synthRes.finalText).toBe('SENTEZ:gemini-2.5-flash');
    expect(synthRes.contributions).toHaveLength(2);

    const parRes = await executeFuseCompletion({
      fuse: { ...baseFuse, mode: 'parallel' },
      apiKeys: keys,
      messages: [{ id: 'u1', role: 'user', content: 'Test', createdAt: 1 }],
      systemPrompt: 'sys',
      completionFn: async ({ model }) => `OUT:${model}`,
    });
    expect(parRes.finalText).toContain('OUT:gemini-2.5-flash');
    expect(parRes.finalText).toContain('OUT:deepseek-ai/deepseek-r1');

    const pipeRes = await executeFuseCompletion({
      fuse: { ...baseFuse, mode: 'pipeline' },
      apiKeys: keys,
      messages: [{ id: 'u1', role: 'user', content: 'Kod yaz', createdAt: 1 }],
      systemPrompt: 'sys',
      completionFn: async ({ model, messages }) => {
        const last = messages[messages.length - 1]?.content || '';
        return `${model}|${last.slice(0, 15)}`;
      },
    });
    expect(pipeRes.contributions).toHaveLength(2);
    expect(pipeRes.finalText).toContain('deepseek-ai/deepseek-r1');
  });

  it('maps code languages to file extensions for Code Bubble downloads', () => {
    expect(getExtensionForLanguage('python')).toBe('py');
    expect(getExtensionForLanguage('tsx')).toBe('tsx');
    expect(getExtensionForLanguage('html')).toBe('html');
    expect(getExtensionForLanguage('unknownlang')).toBe('txt');
  });
});
