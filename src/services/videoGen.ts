import { ApiKeyProfile, VideoGenerationResult, VideoProviderKind } from '../types';

export interface VideoGenerationRequest {
  profile: ApiKeyProfile;
  model: string;
  prompt: string;
  aspectRatio?: '16:9' | '9:16' | '1:1';
  durationSec?: number;
  imageBase64?: string;
  imageMimeType?: string;
  onProgress?: (statusText: string) => void;
  signal?: AbortSignal;
}

function normalizeBase(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('İptal edildi'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new Error('İptal edildi'));
      },
      { once: true },
    );
  });
}

function getByJsonPath(obj: unknown, path?: string): unknown {
  if (!path || !obj || typeof obj !== 'object') return undefined;
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

async function fetchVideoAsPlayableUrl(url: string, headers: Record<string, string> = {}): Promise<string> {
  try {
    const res = await fetch(url, { headers });
    if (!res.ok) return url;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return url;
  }
}

export async function generateVideo(req: VideoGenerationRequest): Promise<VideoGenerationResult> {
  const {
    profile,
    model,
    prompt,
    aspectRatio = '16:9',
    durationSec = 5,
    imageBase64,
    imageMimeType = 'image/png',
    onProgress,
    signal,
  } = req;
  const provider = profile.provider as VideoProviderKind;
  const baseUrl = normalizeBase(profile.baseUrl);
  const jobId = crypto.randomUUID ? crypto.randomUUID() : `vid-${Date.now()}`;
  const createdAt = Date.now();

  onProgress?.('Video isteği gönderiliyor...');

  if (provider === 'gemini_veo') {
    const instance: Record<string, unknown> = { prompt };
    if (imageBase64) {
      instance.image = { bytesBase64Encoded: imageBase64, mimeType: imageMimeType };
    }
    const res = await fetch(
      `${baseUrl}/models/${encodeURIComponent(model)}:predictLongRunning?key=${encodeURIComponent(profile.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [instance],
          parameters: {
            aspectRatio,
            durationSeconds: durationSec,
          },
        }),
        signal,
      },
    );
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Google Veo hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const op = (await res.json()) as { name?: string };
    if (!op.name) throw new Error('Veo işlem kimliği (operation name) dönmedi');

    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Veo video işleniyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const pollRes = await fetch(`${baseUrl}/${op.name}?key=${encodeURIComponent(profile.apiKey)}`, {
        signal,
      });
      if (!pollRes.ok) continue;
      const pollData = (await pollRes.json()) as {
        done?: boolean;
        error?: { message?: string };
        response?: {
          generateVideoResponse?: {
            generatedSamples?: Array<{ video?: { uri?: string } }>;
          };
          videos?: Array<{ gcsUri?: string; bytesBase64Encoded?: string }>;
        };
      };
      if (pollData.error?.message) throw new Error(pollData.error.message);
      if (pollData.done) {
        const uri = pollData.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
        if (uri) {
          const authUrl = uri.includes('?')
            ? `${uri}&key=${encodeURIComponent(profile.apiKey)}`
            : `${uri}?key=${encodeURIComponent(profile.apiKey)}`;
          const playable = await fetchVideoAsPlayableUrl(authUrl);
          return {
            jobId,
            provider,
            model,
            prompt,
            status: 'completed',
            videoUrl: playable,
            aspectRatio,
            durationSec,
            createdAt,
          };
        }
        const b64 = pollData.response?.videos?.[0]?.bytesBase64Encoded;
        if (b64) {
          return {
            jobId,
            provider,
            model,
            prompt,
            status: 'completed',
            videoUrl: `data:video/mp4;base64,${b64}`,
            aspectRatio,
            durationSec,
            createdAt,
          };
        }
        throw new Error('Veo tamamlandı ancak video bağlantısı bulunamadı.');
      }
    }
    throw new Error('Veo video oluşturma zaman aşımına uğradı.');
  }

  if (provider === 'openai_sora') {
    const size = aspectRatio === '9:16' ? '720x1280' : aspectRatio === '1:1' ? '1024x1024' : '1280x720';
    const res = await fetch(`${baseUrl}/videos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        size,
        seconds: String(durationSec),
      }),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OpenAI Sora hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { id: string; status?: string };
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Sora video hazırlanıyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/videos/${created.id}`, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const data = (await poll.json()) as { status?: string; error?: { message?: string } };
      if (data.status === 'failed') throw new Error(data.error?.message || 'Sora video başarısız');
      if (data.status === 'completed') {
        const playable = await fetchVideoAsPlayableUrl(`${baseUrl}/videos/${created.id}/content`, {
          Authorization: `Bearer ${profile.apiKey}`,
        });
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: playable,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Sora zaman aşımına uğradı.');
  }

  if (provider === 'runway') {
    const endpoint = imageBase64 ? `${baseUrl}/image_to_video` : `${baseUrl}/text_to_video`;
    const body: Record<string, unknown> = {
      model,
      promptText: prompt,
      ratio: aspectRatio === '9:16' ? '720:1280' : aspectRatio === '1:1' ? '960:960' : '1280:720',
      duration: durationSec <= 5 ? 5 : 10,
    };
    if (imageBase64) {
      body.promptImage = `data:${imageMimeType};base64,${imageBase64}`;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
        'X-Runway-Version': '2024-11-06',
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Runway hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const task = (await res.json()) as { id: string };
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Runway render ediyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/tasks/${task.id}`, {
        headers: {
          Authorization: `Bearer ${profile.apiKey}`,
          'X-Runway-Version': '2024-11-06',
        },
        signal,
      });
      if (!poll.ok) continue;
      const statusData = (await poll.json()) as {
        status?: string;
        output?: string[];
        failure?: string;
      };
      if (statusData.status === 'FAILED') throw new Error(statusData.failure || 'Runway başarısız');
      if (statusData.status === 'SUCCEEDED' && statusData.output?.[0]) {
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: statusData.output[0],
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Runway zaman aşımına uğradı.');
  }

  if (provider === 'luma') {
    const body: Record<string, unknown> = {
      model,
      prompt,
      aspect_ratio: aspectRatio,
      duration: `${durationSec}s`,
    };
    if (imageBase64) {
      body.keyframes = {
        frame0: { type: 'image', url: `data:${imageMimeType};base64,${imageBase64}` },
      };
    }
    const res = await fetch(`${baseUrl}/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Luma hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { id: string };
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Luma Dream Machine oluşturuyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/generations/${created.id}`, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const data = (await poll.json()) as {
        state?: string;
        failure_reason?: string;
        assets?: { video?: string };
      };
      if (data.state === 'failed') throw new Error(data.failure_reason || 'Luma başarısız');
      if (data.state === 'completed' && data.assets?.video) {
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: data.assets.video,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Luma zaman aşımına uğradı.');
  }

  if (provider === 'fal') {
    const authHeader = profile.apiKey.startsWith('Key ') ? profile.apiKey : `Key ${profile.apiKey}`;
    const input: Record<string, unknown> = {
      prompt,
      aspect_ratio: aspectRatio,
      duration: String(durationSec),
    };
    if (imageBase64) {
      input.image_url = `data:${imageMimeType};base64,${imageBase64}`;
    }
    const res = await fetch(`${baseUrl}/${model}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(input),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`fal.ai hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const queued = (await res.json()) as { status_url?: string; response_url?: string };
    if (!queued.status_url || !queued.response_url) {
      throw new Error('fal.ai kuyruk URL bilgisi dönmedi');
    }
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`fal.ai video üretiyor (${attempt * 3}s)...`);
      await sleep(3000, signal);
      const poll = await fetch(queued.status_url, {
        headers: { Authorization: authHeader },
        signal,
      });
      if (!poll.ok) continue;
      const st = (await poll.json()) as { status?: string };
      if (st.status === 'COMPLETED') {
        const resultRes = await fetch(queued.response_url, {
          headers: { Authorization: authHeader },
          signal,
        });
        const resultData = (await resultRes.json()) as { video?: { url?: string }; url?: string };
        const videoUrl = resultData.video?.url || resultData.url;
        if (!videoUrl) throw new Error('fal.ai video URL bulunamadı');
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('fal.ai zaman aşımına uğradı.');
  }

  if (provider === 'replicate') {
    const input: Record<string, unknown> = { prompt, aspect_ratio: aspectRatio };
    if (imageBase64) {
      input.image = `data:${imageMimeType};base64,${imageBase64}`;
    }
    const isVersionHash = !model.includes('/');
    const endpoint = isVersionHash
      ? `${baseUrl}/predictions`
      : `${baseUrl}/models/${model}/predictions`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify(isVersionHash ? { version: model, input } : { input }),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Replicate hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const pred = (await res.json()) as { id: string; urls?: { get?: string } };
    const pollUrl = pred.urls?.get || `${baseUrl}/predictions/${pred.id}`;
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Replicate işliyor (${attempt * 3}s)...`);
      await sleep(3000, signal);
      const poll = await fetch(pollUrl, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const pData = (await poll.json()) as { status?: string; output?: string | string[]; error?: string };
      if (pData.status === 'failed' || pData.status === 'canceled') {
        throw new Error(pData.error || 'Replicate başarısız');
      }
      if (pData.status === 'succeeded') {
        const outUrl = Array.isArray(pData.output) ? pData.output[0] : pData.output;
        if (!outUrl) throw new Error('Replicate video çıktısı boş');
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: outUrl,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Replicate zaman aşımına uğradı.');
  }

  if (provider === 'kling') {
    const endpoint = imageBase64 ? `${baseUrl}/videos/image2video` : `${baseUrl}/videos/text2video`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify({
        model_name: model,
        prompt,
        aspect_ratio: aspectRatio,
        duration: String(durationSec <= 5 ? 5 : 10),
        ...(imageBase64 ? { image: imageBase64 } : {}),
      }),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Kling hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { data?: { task_id?: string } };
    const taskId = created.data?.task_id;
    if (!taskId) throw new Error('Kling task_id dönmedi');
    const queryBase = imageBase64 ? `${baseUrl}/videos/image2video` : `${baseUrl}/videos/text2video`;

    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Kling video üretiyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${queryBase}/${taskId}`, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const pData = (await poll.json()) as {
        data?: {
          task_status?: string;
          task_status_msg?: string;
          task_result?: { videos?: Array<{ url?: string }> };
        };
      };
      if (pData.data?.task_status === 'failed') {
        throw new Error(pData.data.task_status_msg || 'Kling başarısız');
      }
      if (pData.data?.task_status === 'succeed' && pData.data.task_result?.videos?.[0]?.url) {
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: pData.data.task_result.videos[0].url,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Kling zaman aşımına uğradı.');
  }

  if (provider === 'pika') {
    const endpoint = imageBase64
      ? `${baseUrl}/pika/${model}/image-to-video`
      : `${baseUrl}/pika/${model}/text-to-video`;
    const body: Record<string, unknown> = {
      promptText: prompt,
      aspectRatio,
      duration: durationSec <= 5 ? 5 : 10,
    };
    if (imageBase64) {
      body.image = `data:${imageMimeType};base64,${imageBase64}`;
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': profile.apiKey,
      },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Pika hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { id?: string; request_id?: string };
    const reqId = created.request_id || created.id;
    if (!reqId) throw new Error('Pika job ID dönmedi');
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Pika video oluşturuyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/jobs/${reqId}`, {
        headers: { 'X-API-Key': profile.apiKey },
        signal,
      });
      if (!poll.ok) continue;
      const data = (await poll.json()) as {
        status?: string;
        videos?: Array<{ url?: string }>;
        url?: string;
      };
      if (data.status === 'failed' || data.status === 'error') {
        throw new Error('Pika video üretimi başarısız');
      }
      const vidUrl = data.videos?.[0]?.url || data.url;
      if ((data.status === 'finished' || data.status === 'completed') && vidUrl) {
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: vidUrl,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Pika zaman aşımına uğradı.');
  }

  if (provider === 'minimax_hailuo') {
    const res = await fetch(`${baseUrl}/video_generation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt,
        duration: durationSec <= 6 ? 6 : 10,
        ...(imageBase64 ? { first_frame_image: `data:${imageMimeType};base64,${imageBase64}` } : {}),
      }),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`MiniMax Hailuo hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { task_id?: string };
    if (!created.task_id) throw new Error('MiniMax task_id dönmedi');
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Hailuo video işleniyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/query/video_generation?task_id=${created.task_id}`, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const pData = (await poll.json()) as { status?: string; file_id?: string };
      if (pData.status === 'Fail') throw new Error('MiniMax Hailuo başarısız');
      if (pData.status === 'Success' && pData.file_id) {
        const fileRes = await fetch(`${baseUrl}/files/retrieve?file_id=${pData.file_id}`, {
          headers: { Authorization: `Bearer ${profile.apiKey}` },
          signal,
        });
        const fJson = (await fileRes.json()) as { file?: { download_url?: string } };
        if (fJson.file?.download_url) {
          return {
            jobId,
            provider,
            model,
            prompt,
            status: 'completed',
            videoUrl: fJson.file.download_url,
            aspectRatio,
            durationSec,
            createdAt,
          };
        }
      }
    }
    throw new Error('MiniMax Hailuo zaman aşımına uğradı.');
  }

  if (provider === 'seedance') {
    const content: Array<Record<string, unknown>> = [{ type: 'text', text: `${prompt} --ratio ${aspectRatio}` }];
    if (imageBase64) {
      content.push({
        type: 'image_url',
        image_url: { url: `data:${imageMimeType};base64,${imageBase64}` },
      });
    }
    const res = await fetch(`${baseUrl}/contents/generations/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${profile.apiKey}`,
      },
      body: JSON.stringify({ model, content }),
      signal,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`BytePlus Seedance hatası (${res.status}): ${err.slice(0, 350)}`);
    }
    const created = (await res.json()) as { id?: string };
    if (!created.id) throw new Error('Seedance task id dönmedi');
    for (let attempt = 1; attempt <= 90; attempt++) {
      onProgress?.(`Seedance video üretiyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const poll = await fetch(`${baseUrl}/contents/generations/tasks/${created.id}`, {
        headers: { Authorization: `Bearer ${profile.apiKey}` },
        signal,
      });
      if (!poll.ok) continue;
      const pData = (await poll.json()) as {
        status?: string;
        content?: { video_url?: string };
        error?: { message?: string };
      };
      if (pData.status === 'failed') throw new Error(pData.error?.message || 'Seedance başarısız');
      if (pData.status === 'succeeded' && pData.content?.video_url) {
        return {
          jobId,
          provider,
          model,
          prompt,
          status: 'completed',
          videoUrl: pData.content.video_url,
          aspectRatio,
          durationSec,
          createdAt,
        };
      }
    }
    throw new Error('Seedance zaman aşımına uğradı.');
  }

  // Custom generic video endpoint
  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(profile.apiKey ? { Authorization: `Bearer ${profile.apiKey}` } : {}),
      ...(profile.customHeaders || {}),
    },
    body: JSON.stringify({
      model,
      prompt,
      aspect_ratio: aspectRatio,
      duration: durationSec,
      ...(imageBase64 ? { image: `data:${imageMimeType};base64,${imageBase64}` } : {}),
    }),
    signal,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Özel Video API hatası (${res.status}): ${err.slice(0, 350)}`);
  }
  const initial = (await res.json()) as Record<string, unknown>;
  const directUrl =
    (getByJsonPath(initial, profile.customVideoConfig?.resultJsonPath || 'video_url') as string | undefined) ||
    (initial.url as string | undefined) ||
    (initial.video_url as string | undefined);
  if (directUrl) {
    return {
      jobId,
      provider,
      model,
      prompt,
      status: 'completed',
      videoUrl: directUrl,
      aspectRatio,
      durationSec,
      createdAt,
    };
  }
  const pollTemplate = profile.customVideoConfig?.pollUrlTemplate;
  const remoteId = (initial.id as string | undefined) || (initial.task_id as string | undefined);
  if (pollTemplate && remoteId) {
    const pollUrl = pollTemplate.replace('{{id}}', remoteId);
    const doneVals = profile.customVideoConfig?.doneValues || ['completed', 'succeeded', 'done'];
    for (let attempt = 1; attempt <= 60; attempt++) {
      onProgress?.(`Özel video API işliyor (${attempt * 4}s)...`);
      await sleep(4000, signal);
      const pRes = await fetch(pollUrl, {
        headers: {
          ...(profile.apiKey ? { Authorization: `Bearer ${profile.apiKey}` } : {}),
          ...(profile.customHeaders || {}),
        },
        signal,
      });
      if (!pRes.ok) continue;
      const pJson = (await pRes.json()) as Record<string, unknown>;
      const statusVal = String(
        getByJsonPath(pJson, profile.customVideoConfig?.statusJsonPath || 'status') || '',
      ).toLowerCase();
      if (doneVals.includes(statusVal)) {
        const vidUrl = String(
          getByJsonPath(pJson, profile.customVideoConfig?.resultJsonPath || 'video_url') || '',
        );
        if (vidUrl) {
          return {
            jobId,
            provider,
            model,
            prompt,
            status: 'completed',
            videoUrl: vidUrl,
            aspectRatio,
            durationSec,
            createdAt,
          };
        }
      }
    }
  }
  throw new Error('Özel video API yanıtından video URL çıkarılamadı.');
}
