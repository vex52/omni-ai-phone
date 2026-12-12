# OmniAI - Android APK ve Kullanım Rehberi

## 1. Hemen Termux / Telefondan Çalıştırma
```bash
cd ~/omni-ai-phone
node ./node_modules/vite/bin/vite.js --host 0.0.0.0
```
Tarayıcıdan `http://localhost:5173` adresini açıp **"Ana ekrana ekle"** diyerek uygulama gibi kullanabilirsin.

## 2. GitHub Actions ile Otomatik APK Alma (Bilgisayar Gerekmez)
1. Bu klasörü (`~/omni-ai-phone`) GitHub'da yeni bir repoya yükle.
2. GitHub reposunda **Actions** sekmesine gir.
3. `Build Android APK` iş akışı otomatik çalışacaktır.
4. İş bitince **Artifacts -> OmniAI-debug-apk** üzerinden `.apk` dosyasını telefonuna indirip kur.

## 3. Bilgisayarda Android Studio ile APK Derleme
```bash
npm install
npm run build
npx cap sync android
npx cap open android
```
Android Studio açılınca **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** adımını izle.

## 4. Skill ZIP Paketi Nasıl Hazırlanır?
Bir klasör içine `SKILL.md` dosyası koyup `.zip` olarak sıkıştırman yeterli:
```markdown
---
name: Video Senaryo Uzmanı
description: Kısa videolar için akıcı senaryolar yazar.
triggers: /senaryo
---

Kullanıcı konu verdiğinde 3 sahneli kısa video senaryosu yaz.
```
Uygulamada `+` tuşuna basıp **Skill Import (ZIP / MD / JSON)** seçeneğinden `.zip` dosyasını seçmen yeterlidir.
