export type ChatProviderKind =
  | 'openai'
  | 'gemini'
  | 'anthropic'
  | 'openrouter'
  | 'groq'
  | 'xai'
  | 'deepseek'
  | 'mistral'
  | 'together'
  | 'perplexity'
  | 'huggingface'
  | 'ollama'
  | 'custom_openai';

export type VideoProviderKind =
  | 'gemini_veo'
  | 'openai_sora'
  | 'runway'
  | 'luma'
  | 'fal'
  | 'replicate'
  | 'kling'
  | 'custom_video';

export type KeyCapability = 'chat' | 'video' | 'audio';

export interface ApiKeyProfile {
  id: string;
  label: string;
  apiKey: string;
  provider: ChatProviderKind | VideoProviderKind;
  category: 'chat' | 'video';
  baseUrl: string;
  defaultModel: string;
  availableModels: string[];
  customHeaders?: Record<string, string>;
  /** Custom JSON body template for custom_video endpoints */
  customVideoConfig?: {
    pollUrlTemplate?: string;
    resultJsonPath?: string;
    statusJsonPath?: string;
    doneValues?: string[];
  };
  createdAt: number;
}

export type AttachmentKind =
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'archive'
  | 'code'
  | 'binary';

export interface ProcessedAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  /** Preview URL (object URL or data URL) for UI */
  previewUrl?: string;
  /** Raw base64 (without data: prefix) for inline multimodal APIs */
  base64Data?: string;
  /** Extracted text content (code, PDF text, DOCX/XLSX/PPTX XML text, ZIP manifest, etc.) */
  extractedText?: string;
  /** Extracted video keyframes as base64 JPEG/PNG (without data: prefix) */
  videoFrames?: Array<{ timestampSec: number; base64: string; mimeType: string }>;
  /** Transcript if audio/video was transcribed */
  transcript?: string;
  /** Media metadata */
  meta?: {
    width?: number;
    height?: number;
    durationSec?: number;
    pageCount?: number;
    fileList?: string[];
    notes?: string;
  };
  /** Keep raw File in memory for Gemini Files API large upload */
  rawFile?: File;
}

export interface VideoGenerationResult {
  jobId: string;
  provider: VideoProviderKind;
  model: string;
  prompt: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progressText?: string;
  videoUrl?: string;
  error?: string;
  aspectRatio?: string;
  durationSec?: number;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: Omit<ProcessedAttachment, 'rawFile'>[];
  videoResult?: VideoGenerationResult;
  modelUsed?: string;
  providerUsed?: string;
  createdAt: number;
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  activeChatKeyId?: string;
  activeModel?: string;
  systemPrompt?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SkillResource {
  path: string;
  content: string;
}

export interface Skill {
  id: string;
  slug: string;
  name: string;
  description: string;
  instructions: string;
  triggers: string[];
  version?: string;
  author?: string;
  enabled: boolean;
  source: 'builtin' | 'zip' | 'file' | 'manual';
  resources: SkillResource[];
  createdAt: number;
}
