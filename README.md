# OmniAI — Evrensel Mobil Yapay Zeka Uygulaması (Android APK + Web)

OmniAI, Android telefonlar için Capacitor + React + TypeScript ile geliştirilmiş evrensel bir yapay zeka sohbet ve medya üretim uygulamasıdır.

## Özellikler
- **Her API Key Desteği:** OpenAI, Google Gemini, Anthropic Claude, OpenRouter, Groq, xAI Grok, DeepSeek, Mistral, Together, Perplexity, HuggingFace, Ollama ve **Özel OpenAI-Uyumlu Base URL**. API key yapıştırıldığında sağlayıcıyı otomatik algılar ve canlı `/models` listesini çeker.
- **Neredeyse Her Dosya Formatı (`+` Menüsü):**
  - Fotoğraf / Görsel (`PNG, JPG, WEBP, GIF, SVG, BMP...`)
  - Video (`MP4, MOV, WebM, MKV, AVI, 3GP...`) — Gemini Files API ile doğrudan gönderim + diğer modeller için otomatik anahtar kare çıkarımı
  - Ses (`MP3, WAV, M4A, OGG, FLAC, AAC...`) + uygulama içi **Ses Kaydı** + Whisper transkripsiyonu
  - Belgeler & Arşivler (`PDF, DOCX, PPTX, XLSX, ZIP, JSON, CSV, PY, JS, TXT, MD...`)
- **Video Oluşturma Modelleri:** Google Veo (`veo-2.0`, `veo-3.0`), OpenAI Sora (`sora-2`), Runway (`gen4_turbo`), Luma (`ray-2`), fal.ai (Kling, Wan, Minimax, Veo), Replicate, Kling AI ve Özel Video Endpointleri.
- **Kolay Skill Sistemi (`+` -> Skill Import):** `.zip`, `.md` (`SKILL.md`) veya `.json` dosyalarını doğrudan telefonundan seçip tek tıkla ekleyebilir, `/komut` ile tetikleyebilir, açıp kapatabilir ve `.zip` olarak dışa aktarabilirsin.

Detaylı APK derleme adımları için [BUILD_APK.md](./BUILD_APK.md) dosyasına bakın.
