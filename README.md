# OmniAI — Evrensel Mobil Yapay Zeka Uygulaması (Android APK + Web)

OmniAI, Android telefonlar için Capacitor + React + TypeScript ile geliştirilmiş evrensel bir yapay zeka sohbet ve medya üretim uygulamasıdır.

## Özellikler
- **40+ Hazır API Sağlayıcı + Sınırsız Özel Endpoint:**
  - **Router, Gateway & Ücretsiz Ağlar:** OpenCode Zen, 9Router (Yerel & Bulut), OpenRouter, Requesty, Kilo Gateway, Chutes AI, Pollinations AI, GitHub Models, LiteLLM Proxy
  - **Hızlı GPU & Çıkarım Sağlayıcıları:** NVIDIA NIM (`nvapi-`), Groq (`gsk_`), Cerebras (`csk-`), SambaNova, Fireworks AI (`fw_`), Together AI, DeepInfra, Hyperbolic, Nebius Token Factory, Novita AI, SiliconFlow, Venice AI, Featherless AI, HuggingFace (`hf_`)
  - **Resmi Büyük Sağlayıcılar:** Google Gemini (`AIza`), OpenAI (`sk-`), Anthropic Claude (`sk-ant-`), xAI Grok (`xai-`), DeepSeek, Mistral AI, Perplexity (`pplx-`), Cohere, Moonshot (Kimi), Alibaba Qwen (DashScope), Zhipu AI (GLM), MiniMax, Cloudflare Workers AI
  - **Yerel & Özel:** Ollama, LM Studio / vLLM / Jan ve herhangi bir özel OpenAI-uyumlu Base URL
  - API key yapıştırıldığında sağlayıcıyı otomatik algılar ve canlı `/models` listesini çeker.
- **Neredeyse Her Dosya Formatı (`+` Menüsü):**
  - Fotoğraf / Görsel (`PNG, JPG, WEBP, GIF, SVG, BMP...`)
  - Video (`MP4, MOV, WebM, MKV, AVI, 3GP...`) — Gemini Files API ile doğrudan yükleme + diğer modeller için otomatik anahtar kare çıkarımı
  - Ses (`MP3, WAV, M4A, OGG, FLAC, AAC...`) + uygulama içi **Ses Kaydı** + Whisper transkripsiyonu
  - Belgeler & Arşivler (`PDF, DOCX, PPTX, XLSX, ZIP, JSON, CSV, PY, JS, TXT, MD...`)
- **Video Oluşturma Modelleri (11 Hazır + Özel):** Google Veo, OpenAI Sora, Runway, Luma Dream Machine, fal.ai (Kling / Wan / Minimax / Veo), Replicate, Kling AI, Pika 2.5, MiniMax Hailuo, BytePlus Seedance ve Özel Video Endpointleri.
- **Kolay Skill Sistemi (`+` -> Skill Import):** `.zip`, `.md` (`SKILL.md`) veya `.json` dosyalarını doğrudan telefonundan seçip tek tıkla ekleyebilir, `/komut` ile tetikleyebilir, açıp kapatabilir ve `.zip` olarak dışa aktarabilirsin.

Detaylı APK derleme adımları için [BUILD_APK.md](./BUILD_APK.md) dosyasına bakın.
