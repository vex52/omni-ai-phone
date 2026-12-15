import JSZip from 'jszip';
import { Skill, SkillResource } from '../types';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom-skill';
}

export function parseSkillMarkdown(
  rawMd: string,
  fallbackName = 'Yeni Skill',
): {
  name: string;
  slug: string;
  description: string;
  instructions: string;
  triggers: string[];
  version?: string;
  author?: string;
} {
  const trimmed = rawMd.trim();
  const fmMatch = trimmed.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = trimmed;

  if (fmMatch) {
    const fmBlock = fmMatch[1];
    body = fmMatch[2].trim();
    for (const line of fmBlock.split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const key = line.slice(0, idx).trim().toLowerCase();
        const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        meta[key] = val;
      }
    }
  } else {
    const headingMatch = trimmed.match(/^#\s+(.+)/);
    if (headingMatch) {
      meta.name = headingMatch[1].trim();
    }
  }

  const name = meta.name || fallbackName;
  const slug = slugify(meta.slug || name);
  const description =
    meta.description ||
    body
      .split(/\r?\n/)
      .find((l) => l.trim() && !l.startsWith('#'))
      ?.trim()
      .slice(0, 140) ||
    'İçe aktarılmış yapay zeka skill paketi';
  const triggers = meta.triggers
    ? meta.triggers
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [`/${slug}`];

  return {
    name,
    slug,
    description,
    instructions: body || trimmed,
    triggers,
    version: meta.version,
    author: meta.author,
  };
}

/**
 * Imports one or more skills from a .zip archive.
 * Supports:
 * 1. Standard SKILL.md (+ optional skill.json + references/* + scripts/*)
 * 2. Multi-skill ZIP bundles containing subfolders each with SKILL.md
 * 3. Any ZIP containing .md/.txt/.json prompt files
 */
export async function importSkillsFromZip(file: File): Promise<Skill[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const entries = Object.values(zip.files).filter(
    (f) => !f.dir && !f.name.startsWith('__MACOSX') && !f.name.includes('/._'),
  );
  if (!entries.length) {
    throw new Error('ZIP dosyası boş.');
  }

  const skillMdEntries = entries.filter((e) => /(^|\/)SKILL\.md$/i.test(e.name));
  const imported: Skill[] = [];

  if (skillMdEntries.length > 0) {
    for (const mdEntry of skillMdEntries) {
      const folderPrefix = mdEntry.name.includes('/')
        ? mdEntry.name.slice(0, mdEntry.name.lastIndexOf('/') + 1)
        : '';
      const rawMd = await mdEntry.async('string');
      const fallbackName =
        folderPrefix.replace(/\/$/, '').split('/').pop() || file.name.replace(/\.zip$/i, '');
      const parsed = parseSkillMarkdown(rawMd, fallbackName);

      // Optional skill.json / manifest.json in same folder
      const jsonEntry = entries.find(
        (e) =>
          e.name === `${folderPrefix}skill.json` || e.name === `${folderPrefix}manifest.json`,
      );
      if (jsonEntry) {
        try {
          const jsonMeta = JSON.parse(await jsonEntry.async('string')) as Partial<Skill>;
          if (jsonMeta.name) parsed.name = jsonMeta.name;
          if (jsonMeta.description) parsed.description = jsonMeta.description;
          if (jsonMeta.instructions) parsed.instructions = `${parsed.instructions}\n\n${jsonMeta.instructions}`;
          if (Array.isArray(jsonMeta.triggers)) parsed.triggers = jsonMeta.triggers;
        } catch {
          // Ignore malformed optional JSON
        }
      }

      // Collect references, scripts, prompts inside the skill folder
      const resources: SkillResource[] = [];
      for (const other of entries) {
        if (other.name === mdEntry.name || !other.name.startsWith(folderPrefix)) continue;
        if (/\.(md|txt|json|yaml|yml|py|js|ts|sh)$/i.test(other.name)) {
          const content = await other.async('string');
          resources.push({
            path: other.name.slice(folderPrefix.length),
            content: content.slice(0, 15000),
          });
        }
      }

      imported.push({
        id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}-${Math.random()}`,
        slug: parsed.slug,
        name: parsed.name,
        description: parsed.description,
        instructions: parsed.instructions,
        triggers: parsed.triggers,
        version: parsed.version,
        author: parsed.author,
        enabled: true,
        source: 'zip',
        resources: resources.slice(0, 12),
        createdAt: Date.now(),
      });
    }
    return imported;
  }

  // Fallback: ZIP without SKILL.md -> check skill.json or combine .md/.txt files
  const jsonOnly = entries.find((e) => /(^|\/)(skill|manifest)\.json$/i.test(e.name));
  if (jsonOnly) {
    const parsed = JSON.parse(await jsonOnly.async('string')) as Partial<Skill>;
    const name = parsed.name || file.name.replace(/\.zip$/i, '');
    return [
      {
        id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}`,
        slug: slugify(parsed.slug || name),
        name,
        description: parsed.description || 'ZIP JSON Skill paketi',
        instructions: parsed.instructions || '',
        triggers: parsed.triggers || [`/${slugify(name)}`],
        enabled: true,
        source: 'zip',
        resources: [],
        createdAt: Date.now(),
      },
    ];
  }

  const textEntries = entries.filter((e) => /\.(md|txt|prompt)$/i.test(e.name));
  if (!textEntries.length) {
    throw new Error('ZIP içinde SKILL.md, skill.json veya .md/.txt talimat dosyası bulunamadı.');
  }

  const primary = textEntries[0];
  const primaryContent = await primary.async('string');
  const parsed = parseSkillMarkdown(primaryContent, file.name.replace(/\.zip$/i, ''));
  const resources: SkillResource[] = [];
  for (const extra of textEntries.slice(1, 10)) {
    resources.push({ path: extra.name, content: (await extra.async('string')).slice(0, 15000) });
  }

  return [
    {
      id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}`,
      slug: parsed.slug,
      name: parsed.name,
      description: parsed.description,
      instructions: parsed.instructions,
      triggers: parsed.triggers,
      enabled: true,
      source: 'zip',
      resources,
      createdAt: Date.now(),
    },
  ];
}

export async function importSkillFromSingleFile(file: File): Promise<Skill> {
  const raw = await file.text();
  if (file.name.toLowerCase().endsWith('.json')) {
    const json = JSON.parse(raw) as Partial<Skill>;
    const name = json.name || file.name.replace(/\.json$/i, '');
    return {
      id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}`,
      slug: slugify(json.slug || name),
      name,
      description: json.description || 'JSON Skill',
      instructions: json.instructions || raw,
      triggers: json.triggers || [`/${slugify(name)}`],
      enabled: true,
      source: 'file',
      resources: json.resources || [],
      createdAt: Date.now(),
    };
  }
  const parsed = parseSkillMarkdown(raw, file.name.replace(/\.(md|txt)$/i, ''));
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `skill-${Date.now()}`,
    slug: parsed.slug,
    name: parsed.name,
    description: parsed.description,
    instructions: parsed.instructions,
    triggers: parsed.triggers,
    version: parsed.version,
    author: parsed.author,
    enabled: true,
    source: 'file',
    resources: [],
    createdAt: Date.now(),
  };
}

export async function exportSkillToZip(skill: Skill): Promise<Blob> {
  const zip = new JSZip();
  const frontmatter = [
    '---',
    `name: ${skill.name}`,
    `slug: ${skill.slug}`,
    `description: ${skill.description}`,
    `triggers: ${skill.triggers.join(', ')}`,
    ...(skill.version ? [`version: ${skill.version}`] : []),
    '---',
    '',
    skill.instructions,
  ].join('\n');

  zip.file(`${skill.slug}/SKILL.md`, frontmatter);
  for (const res of skill.resources) {
    zip.file(`${skill.slug}/${res.path}`, res.content);
  }
  return zip.generateAsync({ type: 'blob' });
}

export function buildSystemPromptWithSkills(
  baseSystemPrompt: string,
  skills: Skill[],
  userText: string,
): string {
  const active = skills.filter((s) => s.enabled);
  if (!active.length) return baseSystemPrompt;

  const lowerText = userText.toLowerCase();
  const blocks: string[] = [];
  if (baseSystemPrompt.trim()) {
    blocks.push(baseSystemPrompt.trim());
  }

  blocks.push('## Aktif Yetenekler (Skills)');
  for (const skill of active) {
    const explicitlyTriggered = skill.triggers.some((t) => lowerText.includes(t.toLowerCase()));
    const header = `### Skill: ${skill.name} (${skill.triggers.join(', ')})`;
    const resText =
      explicitlyTriggered && skill.resources.length
        ? `\nEk Kaynaklar:\n${skill.resources
            .slice(0, 4)
            .map((r) => `--- ${r.path} ---\n${r.content.slice(0, 3500)}`)
            .join('\n')}`
        : '';
    blocks.push(`${header}\n${skill.instructions}${resText}`);
  }
  return blocks.join('\n\n');
}

export const DEFAULT_BUILTIN_SKILLS: Skill[] = [
  {
    id: 'builtin-media-analyst',
    slug: 'analiz',
    name: 'Evrensel Medya & Dosya Analisti',
    description: 'MP4 video, MP3 ses, PDF, Word/Excel ve kod dosyalarını derinlemesine analiz eder.',
    instructions:
      'Kullanıcı bir video, ses, PDF, doküman veya kod dosyası paylaştığında önce dosya türünü ve önemli bulguları özetle, ardından kullanıcının sorusuna net ve yapılandırılmış şekilde yanıt ver.',
    triggers: ['/analiz'],
    version: '1.0',
    enabled: true,
    source: 'builtin',
    resources: [],
    createdAt: 1,
  },
  {
    id: 'builtin-video-prompt',
    slug: 'videoprompt',
    name: 'Video Prompt Mühendisi',
    description: 'Veo, Sora, Runway, Luma ve Kling için sinematik video promptları yazar.',
    instructions:
      'Kullanıcı video fikri istediğinde kamera hareketi, ışık, lens, stil, atmosfer ve sahne geçişlerini içeren yüksek kaliteli İngilizce video üretim promptları hazırla. Kullanıcı isterse /video komutuyla doğrudan üretebileceğini hatırlat.',
    triggers: ['/videoprompt'],
    version: '1.0',
    enabled: true,
    source: 'builtin',
    resources: [],
    createdAt: 2,
  },
  {
    id: 'builtin-software-coder',
    slug: 'kod',
    name: 'Yazılım & Kod Geliştirici',
    description: 'Temiz, çalışır, dil etiketli kod blokları (code baloncuğu) ve tam projeler üretir.',
    instructions:
      'Kullanıcı yazılım, uygulama, script veya hata düzeltme istediğinde tüm kodları mutlaka dil etiketiyle (ör. ```python, ```tsx, ```html) eksiksiz kod blokları içinde yaz; yarım kod veya "...geri kalanı" bırakma.',
    triggers: ['/kod'],
    version: '1.0',
    enabled: true,
    source: 'builtin',
    resources: [],
    createdAt: 3,
  },
];
