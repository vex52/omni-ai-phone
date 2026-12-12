import {
  ApiKeyProfile,
  ChatMessage,
  ChatProviderKind,
  ProcessedAttachment,
  VideoProviderKind,
} from '../types';

export type ProviderGroup =
  | 'router'
  | 'inference'
  | 'major'
  | 'local'
  | 'video';

export interface ProviderPreset {
  id: ChatProviderKind | VideoProviderKind;
  name: string;
  group: ProviderGroup;
  category: 'chat' | 'video';
  defaultBaseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  requiresKey: boolean;
  notes: string;
}

export const CHAT_PROVIDER_PRESETS: Record<ChatProviderKind, ProviderPreset> = {
  // === 1. Router, Gateway & Ücretsiz Ağlar ===
  opencode_zen: {
    id: 'opencode_zen',
    name: 'OpenCode Zen',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://opencode.ai/zen/v1',
    defaultModel: 'big-pickle',
    suggestedModels: ['big-pickle', 'glm-4.7-free', 'kimi-k2.5-free', 'gpt-5-nano', 'claude-sonnet-4-5'],
    keyPlaceholder: 'OpenCode Zen API Key (veya public)',
    requiresKey: false,
    notes: 'OpenCode Zen ücretsiz/ücretli model geçidi. Canlı modeller için Yenile butonunu kullan.',
  },
  '9router_local': {
    id: '9router_local',
    name: '9Router (Yerel / Termux)',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'http://127.0.0.1:20128/v1',
    defaultModel: 'cc/claude-sonnet-4-5',
    suggestedModels: ['cc/claude-sonnet-4-5', 'gc/gemini-2.5-flash', 'if/qwen3-coder'],
    keyPlaceholder: '9Router Master Key (opsiyonel)',
    requiresKey: false,
    notes: 'Yerel çalışan 9Router gateway (varsayılan port 20128).',
  },
  '9router_cloud': {
    id: '9router_cloud',
    name: '9Router (Bulut)',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://api.router9.com/v1',
    defaultModel: 'auto',
    suggestedModels: ['auto', 'claude-sonnet-4', 'gpt-4o', 'gemini-2.5-flash'],
    keyPlaceholder: '9Router Cloud API Key...',
    requiresKey: true,
    notes: 'Bulut tabanlı 9Router API geçidi.',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter (300+ Model)',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    suggestedModels: [
      'google/gemini-2.5-flash',
      'anthropic/claude-sonnet-4',
      'openai/gpt-4o',
      'deepseek/deepseek-chat-v3-0324',
      'meta-llama/llama-4-maverick',
    ],
    keyPlaceholder: 'sk-or-v1-...',
    requiresKey: true,
    notes: 'Tek API key ile yüzlerce ücretsiz (:free) ve ücretli modele erişim.',
  },
  requesty: {
    id: 'requesty',
    name: 'Requesty Router',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://router.requesty.ai/v1',
    defaultModel: 'openai/gpt-4o',
    suggestedModels: ['openai/gpt-4o', 'anthropic/claude-sonnet-4', 'google/gemini-2.5-flash'],
    keyPlaceholder: 'rqsty-...',
    requiresKey: true,
    notes: '600+ model destekli birleşik AI yönlendirici.',
  },
  kilo_gateway: {
    id: 'kilo_gateway',
    name: 'Kilo Gateway',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://api.kilo.ai/api/gateway',
    defaultModel: 'anthropic/claude-sonnet-4',
    suggestedModels: ['anthropic/claude-sonnet-4', 'openai/gpt-4o', 'google/gemini-2.5-flash'],
    keyPlaceholder: 'Kilo API Key...',
    requiresKey: true,
    notes: 'Kilo Code evrensel model gateway.',
  },
  chutes: {
    id: 'chutes',
    name: 'Chutes AI (Bittensor)',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://llm.chutes.ai/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3-0324',
    suggestedModels: ['deepseek-ai/DeepSeek-V3-0324', 'deepseek-ai/DeepSeek-R1', 'Qwen/Qwen3-235B-A22B'],
    keyPlaceholder: 'cpk_...',
    requiresKey: true,
    notes: 'Yüksek limitli açık kaynaklı modeller.',
  },
  pollinations: {
    id: 'pollinations',
    name: 'Pollinations AI',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://gen.pollinations.ai/v1',
    defaultModel: 'openai',
    suggestedModels: ['openai', 'mistral', 'deepseek', 'gemini'],
    keyPlaceholder: 'sk_... (veya boş bırakılabilir)',
    requiresKey: false,
    notes: 'Pollinations ücretsiz/anahtarlı çoklu model API.',
  },
  github_models: {
    id: 'github_models',
    name: 'GitHub Models (Ücretsiz Kota)',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'https://models.github.ai/inference',
    defaultModel: 'openai/gpt-4o',
    suggestedModels: ['openai/gpt-4o', 'openai/gpt-4.1', 'meta/llama-3.3-70b-instruct', 'deepseek/DeepSeek-R1'],
    keyPlaceholder: 'ghp_... veya github_pat_...',
    requiresKey: true,
    notes: 'GitHub PAT token ile GPT-4o, Llama ve DeepSeek modellerine ücretsiz erişim.',
  },
  litellm: {
    id: 'litellm',
    name: 'LiteLLM Proxy',
    group: 'router',
    category: 'chat',
    defaultBaseUrl: 'http://127.0.0.1:4000/v1',
    defaultModel: 'gpt-4o',
    suggestedModels: ['gpt-4o', 'claude-sonnet-4', 'gemini-2.5-flash'],
    keyPlaceholder: 'sk-... (opsiyonel)',
    requiresKey: false,
    notes: 'Kendi LiteLLM proxy sunucuna bağlanır.',
  },

  // === 2. Hızlı GPU & Çıkarım Sağlayıcıları ===
  nvidia: {
    id: 'nvidia',
    name: 'NVIDIA NIM (build.nvidia.com)',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'deepseek-ai/deepseek-r1',
    suggestedModels: [
      'deepseek-ai/deepseek-r1',
      'meta/llama-3.3-70b-instruct',
      'qwen/qwen2.5-coder-32b-instruct',
      'nvidia/llama-3.1-nemotron-70b-instruct',
    ],
    keyPlaceholder: 'nvapi-...',
    requiresKey: true,
    notes: 'NVIDIA NIM ücretsiz kredi ve kurumsal çıkarım API kataloğu.',
  },
  groq: {
    id: 'groq',
    name: 'Groq (Ultra Hızlı + Whisper)',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: [
      'llama-3.3-70b-versatile',
      'meta-llama/llama-4-scout-17b-16e-instruct',
      'qwen-qwq-32b',
    ],
    keyPlaceholder: 'gsk_...',
    requiresKey: true,
    notes: 'Çok hızlı metin/görsel + Whisper ses çözümü.',
  },
  cerebras: {
    id: 'cerebras',
    name: 'Cerebras (Ücretsiz Yüksek Hız)',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'llama-3.3-70b',
    suggestedModels: ['llama-3.3-70b', 'qwen-3-32b', 'llama3.1-8b'],
    keyPlaceholder: 'csk-...',
    requiresKey: true,
    notes: 'Dünyanın en hızlı çıkarım yongalarından biri, ücretsiz API kotası verir.',
  },
  sambanova: {
    id: 'sambanova',
    name: 'SambaNova Cloud',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.sambanova.ai/v1',
    defaultModel: 'Meta-Llama-3.3-70B-Instruct',
    suggestedModels: ['Meta-Llama-3.3-70B-Instruct', 'DeepSeek-R1', 'Qwen2.5-72B-Instruct'],
    keyPlaceholder: 'SambaNova API Key...',
    requiresKey: true,
    notes: 'Hızlı açık kaynaklı Llama/DeepSeek/Qwen çıkarımı.',
  },
  fireworks: {
    id: 'fireworks',
    name: 'Fireworks AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.fireworks.ai/inference/v1',
    defaultModel: 'accounts/fireworks/models/deepseek-v3',
    suggestedModels: [
      'accounts/fireworks/models/deepseek-v3',
      'accounts/fireworks/models/llama-v3p3-70b-instruct',
      'accounts/fireworks/models/qwen2p5-72b-instruct',
    ],
    keyPlaceholder: 'fw_...',
    requiresKey: true,
    notes: 'Fireworks sunucusuz hızlı model çıkarımı.',
  },
  together: {
    id: 'together',
    name: 'Together AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.together.xyz/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    suggestedModels: [
      'meta-llama/Llama-3.3-70B-Instruct-Turbo',
      'Qwen/Qwen2.5-72B-Instruct-Turbo',
      'deepseek-ai/DeepSeek-V3',
    ],
    keyPlaceholder: 'Together API key...',
    requiresKey: true,
    notes: 'Açık kaynaklı modeller.',
  },
  deepinfra: {
    id: 'deepinfra',
    name: 'DeepInfra',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.deepinfra.com/v1/openai',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'meta-llama/Llama-3.3-70B-Instruct', 'Qwen/Qwen2.5-72B-Instruct'],
    keyPlaceholder: 'DeepInfra API Key...',
    requiresKey: true,
    notes: 'Ekonomik açık kaynaklı LLM API.',
  },
  hyperbolic: {
    id: 'hyperbolic',
    name: 'Hyperbolic AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.hyperbolic.xyz/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct', 'meta-llama/Llama-3.3-70B-Instruct'],
    keyPlaceholder: 'Hyperbolic API Key...',
    requiresKey: true,
    notes: 'Açık kaynaklı modeller için GPU bulutu.',
  },
  nebius: {
    id: 'nebius',
    name: 'Nebius Token Factory',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.tokenfactory.nebius.com/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'meta-llama/Llama-3.3-70B-Instruct', 'Qwen/Qwen2.5-72B-Instruct'],
    keyPlaceholder: 'Nebius API Key...',
    requiresKey: true,
    notes: 'Nebius AI Studio / Token Factory.',
  },
  novita: {
    id: 'novita',
    name: 'Novita AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.novita.ai/v3/openai',
    defaultModel: 'deepseek/deepseek-v3',
    suggestedModels: ['deepseek/deepseek-v3', 'meta-llama/llama-3.3-70b-instruct', 'qwen/qwen-2.5-72b-instruct'],
    keyPlaceholder: 'Novita API Key...',
    requiresKey: true,
    notes: 'Novita OpenAI-uyumlu çıkarım API.',
  },
  siliconflow: {
    id: 'siliconflow',
    name: 'SiliconFlow',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.siliconflow.com/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: ['deepseek-ai/DeepSeek-V3', 'Qwen/Qwen2.5-72B-Instruct', 'THUDM/glm-4-9b-chat'],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    notes: 'SiliconFlow global API (Çin uç noktası için api.siliconflow.cn/v1 yazabilirsiniz).',
  },
  venice: {
    id: 'venice',
    name: 'Venice AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.venice.ai/api/v1',
    defaultModel: 'llama-3.3-70b',
    suggestedModels: ['llama-3.3-70b', 'deepseek-r1-671b', 'qwen3-235b'],
    keyPlaceholder: 'Venice API Key...',
    requiresKey: true,
    notes: 'Kayıt tutmayan gizlilik odaklı AI API.',
  },
  featherless: {
    id: 'featherless',
    name: 'Featherless AI',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://api.featherless.ai/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct',
    suggestedModels: ['meta-llama/Llama-3.3-70B-Instruct', 'Qwen/Qwen2.5-72B-Instruct'],
    keyPlaceholder: 'rc_...',
    requiresKey: true,
    notes: 'Binlerce açık kaynak HuggingFace modelini sunucusuz çalıştırır.',
  },
  huggingface: {
    id: 'huggingface',
    name: 'HuggingFace Inference',
    group: 'inference',
    category: 'chat',
    defaultBaseUrl: 'https://router.huggingface.co/v1',
    defaultModel: 'Qwen/Qwen2.5-72B-Instruct',
    suggestedModels: ['Qwen/Qwen2.5-72B-Instruct', 'meta-llama/Llama-3.3-70B-Instruct'],
    keyPlaceholder: 'hf_...',
    requiresKey: true,
    notes: 'HuggingFace Router API.',
  },

  // === 3. Büyük Resmi Model Sağlayıcıları ===
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: [
      'gemini-2.5-flash',
      'gemini-2.5-pro',
      'gemini-2.0-flash',
      'gemini-1.5-pro',
    ],
    keyPlaceholder: 'AIzaSy...',
    requiresKey: true,
    notes: 'MP4 video, MP3 ses, PDF ve görselleri doğrudan Files API ile işler.',
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (GPT / o-serisi)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o',
    suggestedModels: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'o4-mini', 'gpt-4o-audio-preview'],
    keyPlaceholder: 'sk-proj-... veya sk-...',
    requiresKey: true,
    notes: 'Görsel, ses (Whisper/Audio) ve belge analizi destekler.',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-20250514',
    suggestedModels: [
      'claude-sonnet-4-20250514',
      'claude-3-7-sonnet-20250219',
      'claude-3-5-haiku-20241022',
    ],
    keyPlaceholder: 'sk-ant-api03-...',
    requiresKey: true,
    notes: 'Görsel ve native PDF analizi destekler.',
  },
  xai: {
    id: 'xai',
    name: 'xAI (Grok)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-3',
    suggestedModels: ['grok-3', 'grok-3-mini', 'grok-2-vision-1212'],
    keyPlaceholder: 'xai-...',
    requiresKey: true,
    notes: 'Grok modelleri (OpenAI uyumlu).',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    notes: 'Kodlama ve akıl yürütme modelleri.',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-large-latest',
    suggestedModels: ['mistral-large-latest', 'pixtral-large-latest', 'codestral-latest'],
    keyPlaceholder: 'Mistral API key...',
    requiresKey: true,
    notes: 'Pixtral ile görsel ve Codestral ile kod desteği.',
  },
  perplexity: {
    id: 'perplexity',
    name: 'Perplexity (Web Aramalı)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.perplexity.ai',
    defaultModel: 'sonar-pro',
    suggestedModels: ['sonar-pro', 'sonar', 'sonar-reasoning-pro'],
    keyPlaceholder: 'pplx-...',
    requiresKey: true,
    notes: 'Canlı internet aramalı yanıtlar.',
  },
  cohere: {
    id: 'cohere',
    name: 'Cohere (Command A/R+)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.cohere.ai/compatibility/v1',
    defaultModel: 'command-a-03-2025',
    suggestedModels: ['command-a-03-2025', 'command-r-plus-08-2024', 'command-r-08-2024'],
    keyPlaceholder: 'Cohere API Key...',
    requiresKey: true,
    notes: 'Cohere OpenAI-uyumluluk uç noktası.',
  },
  moonshot: {
    id: 'moonshot',
    name: 'Moonshot AI (Kimi)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.moonshot.ai/v1',
    defaultModel: 'kimi-k2-0711-preview',
    suggestedModels: ['kimi-k2-0711-preview', 'moonshot-v1-128k', 'moonshot-v1-32k'],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    notes: 'Kimi / Moonshot uzun bağlamlı modeller.',
  },
  dashscope: {
    id: 'dashscope',
    name: 'Alibaba Qwen (DashScope)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-max',
    suggestedModels: ['qwen-max', 'qwen-plus', 'qwen-coder-plus', 'qwen-vl-max'],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    notes: 'Alibaba Cloud resmi Qwen API.',
  },
  zhipu: {
    id: 'zhipu',
    name: 'Zhipu AI (GLM)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-plus',
    suggestedModels: ['glm-4-plus', 'glm-4-flash', 'glm-4v-plus'],
    keyPlaceholder: 'Zhipu API Key...',
    requiresKey: true,
    notes: 'GLM-4 ve GLM-4-Flash ücretsiz/ücretli modeller.',
  },
  minimax: {
    id: 'minimax',
    name: 'MiniMax (Chat)',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.minimax.io/v1',
    defaultModel: 'MiniMax-M1',
    suggestedModels: ['MiniMax-M1', 'MiniMax-Text-01'],
    keyPlaceholder: 'MiniMax API Key...',
    requiresKey: true,
    notes: 'MiniMax OpenAI-uyumlu metin API.',
  },
  cloudflare: {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    group: 'major',
    category: 'chat',
    defaultBaseUrl: 'https://api.cloudflare.com/client/v4/accounts/ACCOUNT_ID/ai/v1',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    suggestedModels: ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen2.5-coder-32b-instruct'],
    keyPlaceholder: 'Cloudflare API Token...',
    requiresKey: true,
    notes: 'Base URL içindeki ACCOUNT_ID kısmını kendi Cloudflare hesap ID ile değiştirin.',
  },

  // === 4. Yerel & Özel ===
  ollama: {
    id: 'ollama',
    name: 'Ollama / Termux Yerel',
    group: 'local',
    category: 'chat',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'llama3.2',
    suggestedModels: ['llama3.2', 'qwen2.5:7b', 'llava'],
    keyPlaceholder: 'Opsiyonel (ollama)',
    requiresKey: false,
    notes: 'Cihazda veya yerel ağda çalışan modeller (Termux Ollama dahil).',
  },
  lmstudio: {
    id: 'lmstudio',
    name: 'LM Studio / vLLM / Jan',
    group: 'local',
    category: 'chat',
    defaultBaseUrl: 'http://127.0.0.1:1234/v1',
    defaultModel: 'local-model',
    suggestedModels: ['local-model'],
    keyPlaceholder: 'Opsiyonel',
    requiresKey: false,
    notes: 'Aynı Wi-Fi ağındaki bilgisayarın yerel sunucusuna bağlanır.',
  },
  custom_openai: {
    id: 'custom_openai',
    name: 'Özel OpenAI-Uyumlu API',
    group: 'local',
    category: 'chat',
    defaultBaseUrl: 'https://api.example.com/v1',
    defaultModel: 'custom-model',
    suggestedModels: ['custom-model'],
    keyPlaceholder: 'Herhangi bir API Key...',
    requiresKey: false,
    notes: 'Base URL ve model adını girerek dünyadaki neredeyse her API keyi kullanın.',
  },
};

export const VIDEO_PROVIDER_PRESETS: Record<VideoProviderKind, ProviderPreset> = {
  gemini_veo: {
    id: 'gemini_veo',
    name: 'Google Veo (Gemini API Key)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'veo-2.0-generate-001',
    suggestedModels: ['veo-2.0-generate-001', 'veo-3.0-generate-preview', 'veo-3.1-generate-preview'],
    keyPlaceholder: 'AIzaSy...',
    requiresKey: true,
    notes: 'Gemini API key ile metinden veya fotoğraftan MP4 video üretir.',
  },
  openai_sora: {
    id: 'openai_sora',
    name: 'OpenAI Sora',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'sora-2',
    suggestedModels: ['sora-2', 'sora-2-pro'],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    notes: 'OpenAI /v1/videos endpointi ile video üretir.',
  },
  runway: {
    id: 'runway',
    name: 'Runway (Gen-3 / Gen-4)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.dev.runwayml.com/v1',
    defaultModel: 'gen4_turbo',
    suggestedModels: ['gen4_turbo', 'gen3a_turbo'],
    keyPlaceholder: 'key_...',
    requiresKey: true,
    notes: 'Görselden veya metinden Runway video üretimi.',
  },
  luma: {
    id: 'luma',
    name: 'Luma Dream Machine (Ray)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.lumalabs.ai/dream-machine/v1',
    defaultModel: 'ray-2',
    suggestedModels: ['ray-2', 'ray-flash-2'],
    keyPlaceholder: 'luma-...',
    requiresKey: true,
    notes: 'Yüksek kaliteli sinematik video üretimi.',
  },
  fal: {
    id: 'fal',
    name: 'fal.ai (Kling / Wan / Veo / Hailuo)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://queue.fal.run',
    defaultModel: 'fal-ai/kling-video/v2/master/text-to-video',
    suggestedModels: [
      'fal-ai/kling-video/v2/master/text-to-video',
      'fal-ai/wan/v2.1/t2v-480p',
      'fal-ai/minimax/video-01',
      'fal-ai/veo2',
    ],
    keyPlaceholder: 'fal_... veya key_id:key_secret',
    requiresKey: true,
    notes: 'Tek fal.ai key ile Kling, Wan, Minimax ve Veo modellerini çalıştırır.',
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate Video Modelleri',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.replicate.com/v1',
    defaultModel: 'minimax/video-01',
    suggestedModels: ['minimax/video-01', 'wavespeedai/wan-2.1-t2v-480p', 'luma/ray'],
    keyPlaceholder: 'r8_...',
    requiresKey: true,
    notes: 'Replicate API token ile her video modelini çalıştırır.',
  },
  kling: {
    id: 'kling',
    name: 'Kling AI (Resmi API)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.klingai.com/v1',
    defaultModel: 'kling-v2-master',
    suggestedModels: ['kling-v2-master', 'kling-v1-6'],
    keyPlaceholder: 'Kling API Key / Bearer Token...',
    requiresKey: true,
    notes: 'Kling doğrudan API veya Bearer token.',
  },
  pika: {
    id: 'pika',
    name: 'Pika Labs (Pika 2.5)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.dev.pika.art/v1/media',
    defaultModel: 'pika-2.5',
    suggestedModels: ['pika-2.5', 'pika-2.2'],
    keyPlaceholder: 'Pika X-API-Key...',
    requiresKey: true,
    notes: 'Pika resmi video oluşturma API.',
  },
  minimax_hailuo: {
    id: 'minimax_hailuo',
    name: 'MiniMax / Hailuo Video',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.minimax.io/v1',
    defaultModel: 'MiniMax-Hailuo-02',
    suggestedModels: ['MiniMax-Hailuo-02', 'video-01'],
    keyPlaceholder: 'MiniMax API Key...',
    requiresKey: true,
    notes: 'MiniMax Hailuo video üretimi.',
  },
  seedance: {
    id: 'seedance',
    name: 'BytePlus Seedance (ModelArk)',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://ark.ap-southeast.bytepluses.com/api/v3',
    defaultModel: 'seedance-1-0-pro-250528',
    suggestedModels: ['seedance-1-0-pro-250528', 'seedance-1-0-lite-t2v-250428'],
    keyPlaceholder: 'BytePlus ARK API Key...',
    requiresKey: true,
    notes: 'ByteDance Seedance video API.',
  },
  custom_video: {
    id: 'custom_video',
    name: 'Özel Video API Endpoint',
    group: 'video',
    category: 'video',
    defaultBaseUrl: 'https://api.example.com/v1/videos',
    defaultModel: 'custom-video-model',
    suggestedModels: ['custom-video-model'],
    keyPlaceholder: 'API Key...',
    requiresKey: false,
    notes: 'Herhangi bir video üretim API keyi ve endpointi bağlayın.',
  },
};

export function detectProviderFromKey(
  rawKey: string,
): { provider: ChatProviderKind | VideoProviderKind; category: 'chat' | 'video'; label: string } | null {
  const key = rawKey.trim();
  if (!key) return null;
  if (key.startsWith('AIza')) {
    return { provider: 'gemini', category: 'chat', label: 'Google Gemini (Veo Video dahil)' };
  }
  if (key.startsWith('nvapi-')) {
    return { provider: 'nvidia', category: 'chat', label: 'NVIDIA NIM' };
  }
  if (key.startsWith('sk-ant-')) {
    return { provider: 'anthropic', category: 'chat', label: 'Anthropic Claude' };
  }
  if (key.startsWith('sk-or-')) {
    return { provider: 'openrouter', category: 'chat', label: 'OpenRouter' };
  }
  if (key.startsWith('gsk_')) {
    return { provider: 'groq', category: 'chat', label: 'Groq' };
  }
  if (key.startsWith('csk-')) {
    return { provider: 'cerebras', category: 'chat', label: 'Cerebras' };
  }
  if (key.startsWith('fw_')) {
    return { provider: 'fireworks', category: 'chat', label: 'Fireworks AI' };
  }
  if (key.startsWith('cpk_')) {
    return { provider: 'chutes', category: 'chat', label: 'Chutes AI' };
  }
  if (key.startsWith('ghp_') || key.startsWith('github_pat_')) {
    return { provider: 'github_models', category: 'chat', label: 'GitHub Models' };
  }
  if (key.startsWith('xai-')) {
    return { provider: 'xai', category: 'chat', label: 'xAI Grok' };
  }
  if (key.startsWith('pplx-')) {
    return { provider: 'perplexity', category: 'chat', label: 'Perplexity' };
  }
  if (key.startsWith('hf_')) {
    return { provider: 'huggingface', category: 'chat', label: 'HuggingFace' };
  }
  if (key.startsWith('r8_')) {
    return { provider: 'replicate', category: 'video', label: 'Replicate Video' };
  }
  if (key.startsWith('fal_') || /^[a-f0-9-]{36}:[a-f0-9]+$/i.test(key)) {
    return { provider: 'fal', category: 'video', label: 'fal.ai Video' };
  }
  if (key.startsWith('luma-')) {
    return { provider: 'luma', category: 'video', label: 'Luma Dream Machine' };
  }
  if (key.startsWith('key_')) {
    return { provider: 'runway', category: 'video', label: 'Runway' };
  }
  if (key.startsWith('sk-')) {
    return { provider: 'openai', category: 'chat', label: 'OpenAI (veya DeepSeek/Moonshot/Uyumlu)' };
  }
  return null;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export async function fetchProviderModels(profile: ApiKeyProfile): Promise<string[]> {
  const baseUrl = normalizeBaseUrl(profile.baseUrl);
  const headers: Record<string, string> = { ...(profile.customHeaders || {}) };

  if (profile.provider === 'gemini' || profile.provider === 'gemini_veo') {
    const res = await fetch(`${baseUrl}/models?key=${encodeURIComponent(profile.apiKey)}`, { headers });
    if (!res.ok) throw new Error(`Gemini modeller alınamadı (${res.status})`);
    const data = (await res.json()) as { models?: Array<{ name: string; supportedGenerationMethods?: string[] }> };
    const list = (data.models || [])
      .map((m) => m.name.replace(/^models\//, ''))
      .filter((name) =>
        profile.provider === 'gemini_veo' ? name.includes('veo') : !name.includes('embedding'),
      );
    return list.length ? list : CHAT_PROVIDER_PRESETS.gemini.suggestedModels;
  }

  if (profile.provider === 'anthropic') {
    const res = await fetch(`${baseUrl}/models`, {
      headers: {
        'x-api-key': profile.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        ...headers,
      },
    });
    if (!res.ok) throw new Error(`Anthropic modeller alınamadı (${res.status})`);
    const data = (await res.json()) as { data?: Array<{ id: string }> };
    return (data.data || []).map((m) => m.id);
  }

  // OpenAI-compatible /models endpoint
  if (profile.apiKey) {
    headers['Authorization'] = `Bearer ${profile.apiKey}`;
  }
  const res = await fetch(`${baseUrl}/models`, { headers });
  if (!res.ok) throw new Error(`Modeller alınamadı (${res.status})`);
  const data = (await res.json()) as
    | Array<{ id?: string; name?: string } | string>
    | { data?: Array<{ id?: string; name?: string }>; models?: Array<{ id?: string; name?: string }> };
  if (Array.isArray(data)) {
    return data
      .map((m) => (typeof m === 'string' ? m : m.id || m.name || ''))
      .filter(Boolean)
      .sort();
  }
  if (Array.isArray(data.data)) {
    return data.data
      .map((m) => m.id || m.name || '')
      .filter(Boolean)
      .sort();
  }
  if (Array.isArray(data.models)) {
    return data.models.map((m) => m.id || m.name || '').filter(Boolean);
  }
  return [];
}

/**
 * Uploads large video/audio/PDF files directly to Google Gemini Files API
 * so Gemini can natively inspect full MP4 videos, MP3 audio, etc.
 */
export async function uploadFileToGemini(
  file: File,
  apiKey: string,
  baseUrl = 'https://generativelanguage.googleapis.com/v1beta',
): Promise<{ fileUri: string; mimeType: string }> {
  const uploadRoot = normalizeBaseUrl(baseUrl).replace(/\/v1beta$/, '');
  const startRes = await fetch(
    `${uploadRoot}/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(file.size),
        'X-Goog-Upload-Header-Content-Type': file.type || 'application/octet-stream',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: { display_name: file.name },
      }),
    },
  );
  if (!startRes.ok) {
    throw new Error(`Gemini dosya yükleme başlatılamadı (${startRes.status})`);
  }
  const uploadUrl = startRes.headers.get('X-Goog-Upload-URL') || startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('Gemini upload URL alınamadı');
  }

  const finalizeRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(file.size),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: file,
  });
  if (!finalizeRes.ok) {
    throw new Error(`Gemini dosya yükleme başarısız (${finalizeRes.status})`);
  }
  const uploaded = (await finalizeRes.json()) as {
    file?: { name: string; uri: string; mimeType: string; state?: string };
  };
  const info = uploaded.file;
  if (!info?.uri) throw new Error('Gemini file URI dönmedi');

  // Wait for ACTIVE state (needed for video files)
  if (info.state && info.state !== 'ACTIVE') {
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const check = await fetch(
        `${uploadRoot}/v1beta/${info.name}?key=${encodeURIComponent(apiKey)}`,
      );
      if (check.ok) {
        const statusData = (await check.json()) as { state?: string; uri?: string; mimeType?: string };
        if (statusData.state === 'ACTIVE') {
          return { fileUri: statusData.uri || info.uri, mimeType: statusData.mimeType || info.mimeType };
        }
        if (statusData.state === 'FAILED') {
          throw new Error('Gemini dosya işleme başarısız oldu.');
        }
      }
    }
  }
  return { fileUri: info.uri, mimeType: info.mimeType || file.type };
}

export interface SendChatOptions {
  profile: ApiKeyProfile;
  model: string;
  messages: ChatMessage[];
  systemPrompt: string;
  attachments?: ProcessedAttachment[];
  onToken?: (partialText: string) => void;
  signal?: AbortSignal;
}

function buildAttachmentTextFallback(att: ProcessedAttachment): string {
  const parts: string[] = [`[Dosya: ${att.name} | Tür: ${att.mimeType} | Boyut: ${Math.round(att.size / 1024)} KB]`];
  if (att.meta?.durationSec) {
    parts.push(`Süre: ${att.meta.durationSec.toFixed(1)} sn`);
  }
  if (att.meta?.width && att.meta?.height) {
    parts.push(`Çözünürlük: ${att.meta.width}x${att.meta.height}`);
  }
  if (att.transcript) {
    parts.push(`--- Ses Çözümü (Transkript) ---\n${att.transcript}`);
  }
  if (att.extractedText) {
    parts.push(`--- Dosya İçeriği ---\n${att.extractedText}`);
  }
  if (att.meta?.notes) {
    parts.push(`Not: ${att.meta.notes}`);
  }
  return parts.join('\n');
}

function isAudioModel(model: string): boolean {
  return model.toLowerCase().includes('audio');
}

function buildOpenAIContentParts(
  text: string,
  attachments: ProcessedAttachment[],
  model: string,
): string | Array<Record<string, unknown>> {
  if (!attachments.length) return text;
  const parts: Array<Record<string, unknown>> = [];
  const textExtras: string[] = [];

  for (const att of attachments) {
    if (att.kind === 'image' && att.base64Data) {
      parts.push({
        type: 'image_url',
        image_url: { url: `data:${att.mimeType};base64,${att.base64Data}` },
      });
    } else if (att.kind === 'video' && att.videoFrames?.length) {
      textExtras.push(buildAttachmentTextFallback(att));
      for (const frame of att.videoFrames) {
        parts.push({
          type: 'image_url',
          image_url: { url: `data:${frame.mimeType};base64,${frame.base64}` },
        });
      }
    } else if (att.kind === 'audio' && att.base64Data && isAudioModel(model)) {
      const fmt = att.mimeType.includes('wav') ? 'wav' : 'mp3';
      parts.push({
        type: 'input_audio',
        input_audio: { data: att.base64Data, format: fmt },
      });
      if (att.transcript) textExtras.push(`[Transkript]: ${att.transcript}`);
    } else {
      textExtras.push(buildAttachmentTextFallback(att));
    }
  }

  const combinedText = [text, ...textExtras].filter(Boolean).join('\n\n');
  if (!parts.length) return combinedText;
  if (combinedText) {
    parts.unshift({ type: 'text', text: combinedText });
  }
  return parts;
}

async function readSSEStream(
  res: Response,
  extractChunk: (jsonLine: string) => string | null,
  onToken?: (fullText: string) => void,
): Promise<string> {
  if (!res.body) {
    const text = await res.text();
    onToken?.(text);
    return text;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      const chunk = extractChunk(payload);
      if (chunk) {
        accumulated += chunk;
        onToken?.(accumulated);
      }
    }
  }
  return accumulated;
}

export async function sendChatCompletion(opts: SendChatOptions): Promise<string> {
  const { profile, model, messages, systemPrompt, attachments = [], onToken, signal } = opts;
  const baseUrl = normalizeBaseUrl(profile.baseUrl);
  const provider = profile.provider as ChatProviderKind;

  if (provider === 'gemini') {
    const geminiContents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === 'system') continue;
      const isLastUser = i === messages.length - 1 && msg.role === 'user';
      const parts: Array<Record<string, unknown>> = [];

      if (msg.content) {
        parts.push({ text: msg.content });
      }
      const msgAttachments = isLastUser ? attachments : [];
      for (const att of msgAttachments) {
        if (
          att.rawFile &&
          (att.kind === 'video' || att.kind === 'audio' || att.kind === 'pdf') &&
          att.size > 4 * 1024 * 1024
        ) {
          const uploaded = await uploadFileToGemini(att.rawFile, profile.apiKey, baseUrl);
          parts.push({ fileData: { mimeType: uploaded.mimeType, fileUri: uploaded.fileUri } });
        } else if (
          att.base64Data &&
          (att.kind === 'image' || att.kind === 'video' || att.kind === 'audio' || att.kind === 'pdf')
        ) {
          parts.push({ inlineData: { mimeType: att.mimeType, data: att.base64Data } });
        } else {
          parts.push({ text: buildAttachmentTextFallback(att) });
        }
        if (att.extractedText && att.kind === 'pdf') {
          parts.push({ text: `[PDF Çıkarılmış Metin - ${att.name}]:\n${att.extractedText.slice(0, 12000)}` });
        }
      }
      if (!parts.length) parts.push({ text: ' ' });
      geminiContents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts,
      });
    }

    const body: Record<string, unknown> = {
      contents: geminiContents,
      ...(systemPrompt.trim() ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
    };

    const url = `${baseUrl}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(profile.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(profile.customHeaders || {}) },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini Hatası (${res.status}): ${errText.slice(0, 350)}`);
    }
    return readSSEStream(
      res,
      (payload) => {
        try {
          const parsed = JSON.parse(payload) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          return parsed.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || null;
        } catch {
          return null;
        }
      },
      onToken,
    );
  }

  if (provider === 'anthropic') {
    const anthropicMessages: Array<{ role: 'user' | 'assistant'; content: unknown }> = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === 'system') continue;
      const isLastUser = i === messages.length - 1 && msg.role === 'user';
      const msgAttachments = isLastUser ? attachments : [];
      if (!msgAttachments.length) {
        anthropicMessages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content || ' ',
        });
      } else {
        const blocks: Array<Record<string, unknown>> = [];
        const textNotes: string[] = [msg.content];
        for (const att of msgAttachments) {
          if (att.kind === 'image' && att.base64Data) {
            blocks.push({
              type: 'image',
              source: { type: 'base64', media_type: att.mimeType, data: att.base64Data },
            });
          } else if (att.kind === 'pdf' && att.base64Data && att.size < 18 * 1024 * 1024) {
            blocks.push({
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: att.base64Data },
            });
          } else if (att.kind === 'video' && att.videoFrames?.length) {
            textNotes.push(buildAttachmentTextFallback(att));
            for (const f of att.videoFrames) {
              blocks.push({
                type: 'image',
                source: { type: 'base64', media_type: f.mimeType, data: f.base64 },
              });
            }
          } else {
            textNotes.push(buildAttachmentTextFallback(att));
          }
        }
        blocks.push({ type: 'text', text: textNotes.filter(Boolean).join('\n\n') || 'Dosyaları incele.' });
        anthropicMessages.push({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: blocks,
        });
      }
    }

    const res = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': profile.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        ...(profile.customHeaders || {}),
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        stream: true,
        ...(systemPrompt.trim() ? { system: systemPrompt } : {}),
        messages: anthropicMessages,
      }),
      signal,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Claude Hatası (${res.status}): ${errText.slice(0, 350)}`);
    }
    return readSSEStream(
      res,
      (payload) => {
        try {
          const parsed = JSON.parse(payload) as {
            type?: string;
            delta?: { type?: string; text?: string };
          };
          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            return parsed.delta.text;
          }
          return null;
        } catch {
          return null;
        }
      },
      onToken,
    );
  }

  // OpenAI & all OpenAI-compatible providers (OpenRouter, Groq, xAI, DeepSeek, Mistral, Together, Perplexity, HF, Ollama, Custom)
  const openaiMessages: Array<{ role: string; content: unknown }> = [];
  if (systemPrompt.trim()) {
    openaiMessages.push({ role: 'system', content: systemPrompt });
  }
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (msg.role === 'system') continue;
    const isLastUser = i === messages.length - 1 && msg.role === 'user';
    const content = isLastUser
      ? buildOpenAIContentParts(msg.content, attachments, model)
      : msg.content;
    openaiMessages.push({ role: msg.role, content });
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(profile.customHeaders || {}),
  };
  if (profile.apiKey.trim()) {
    headers['Authorization'] = `Bearer ${profile.apiKey.trim()}`;
  }
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = 'https://omniai.phone';
    headers['X-Title'] = 'OmniAI Phone';
  }

  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: openaiMessages,
      stream: true,
    }),
    signal,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${CHAT_PROVIDER_PRESETS[provider]?.name || 'API'} Hatası (${res.status}): ${errText.slice(0, 350)}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const full = json.choices?.[0]?.message?.content || '';
    onToken?.(full);
    return full;
  }

  return readSSEStream(
    res,
    (payload) => {
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        return parsed.choices?.[0]?.delta?.content || null;
      } catch {
        return null;
      }
    },
    onToken,
  );
}
