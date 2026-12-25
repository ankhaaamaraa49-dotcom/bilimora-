import { ThinkingLevel } from '@google/genai';
import { getGeminiApiKey } from '../config/env.ts';
import {
  classifyGeminiError,
  executeGeminiWithResilience,
  GeminiQuotaExceededError,
  GeminiUnavailableError,
  sanitizeLogMessage,
} from '../geminiResilience.ts';
import {
  generateContentWithTextFallback,
  getSharedAIClient,
  getSharedTtsAIClient,
  recordAiCallMetric,
} from './aiClient.ts';

export type DrawingAspectRatio = '1:1' | '4:3' | '16:9' | '3:4' | '9:16';
export type DrawingStyle = 'illustration' | 'diagram' | 'concept' | 'realistic' | 'sketch';
export type TtsVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface GeneratedDrawingResult {
  imageDataUrl: string;
  mimeType: string;
  caption: string;
  prompt: string;
  aspectRatio: DrawingAspectRatio;
}

export interface GeneratedSpeechResult {
  audioDataUrl: string;
  mimeType: string;
  voiceName: TtsVoiceName;
  spokenText: string;
}

const STYLE_HINTS: Record<DrawingStyle, string> = {
  illustration: 'Expressive, richly detailed digital illustration with clean composition and balanced lighting.',
  diagram: 'Clear, clean educational visual diagram with well-separated elements and crisp geometry.',
  concept: 'Atmospheric concept art with strong silhouette, depth, and cohesive color harmony.',
  realistic: 'Photorealistic high-detail scene with natural lighting and realistic textures.',
  sketch: 'Artistic hand-drawn ink and watercolor sketchbook style with fine linework.',
};

const ASPECT_VIEWBOX: Record<DrawingAspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1280, height: 720 },
  '4:3': { width: 1024, height: 768 },
  '1:1': { width: 960, height: 960 },
  '3:4': { width: 768, height: 1024 },
  '9:16': { width: 720, height: 1280 },
};

export function sanitizeGeneratedSvg(
  rawText: string,
  width: number = 1280,
  height: number = 720
): string | null {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/```(?:svg|xml|html)?/gi, '')
    .replace(/```/g, '')
    .trim();

  const match = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;

  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(?:iframe|object|embed|applet|meta|link)\b[^>]*?(?:\/>|>[\s\S]*?<\/\w+>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|xlink:href)\s*=\s*(['"])\s*(?:javascript:|vbscript:|data:text\/html|https?:\/\/)[^'"]*\1/gi, '');

  svg = svg.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    let nextAttrs = attrs || '';
    if (!/\bxmlns\s*=/i.test(nextAttrs)) {
      nextAttrs += ' xmlns="http://www.w3.org/2000/svg"';
    }
    if (!/\bviewBox\s*=/i.test(nextAttrs)) {
      nextAttrs += ` viewBox="0 0 ${width} ${height}"`;
    }
    return `<svg${nextAttrs}>`;
  });

  if (svg.length < 120 || !/<(?:path|circle|rect|ellipse|polygon|line|polyline|g)\b/i.test(svg)) {
    return null;
  }

  return svg;
}

let rasterImageCooldownUntil = 0;

export function resetRasterImageCooldownForTests(): void {
  rasterImageCooldownUntil = 0;
}

async function generateGeminiVectorIllustration(params: {
  prompt: string;
  aspectRatio: DrawingAspectRatio;
  style: DrawingStyle;
  lang?: string;
}): Promise<GeneratedDrawingResult> {
  const { width, height } = ASPECT_VIEWBOX[params.aspectRatio] || ASPECT_VIEWBOX['16:9'];
  const langLabel =
    params.lang === 'en' ? 'English' : params.lang === 'mn' ? 'Mongolian' : 'Russian';

  const systemInstruction = `You are a master editorial, storybook, and scientific SVG illustrator.
Create a crisp, expressive, full-canvas vector illustration in pure SVG for the user's text prompt.
Rules:
1. Return ONLY a single valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">...</svg> document (no markdown fences, no commentary).
2. Compose clean, vivid layered art (25–55 compact elements) with <defs> gradients, sky/atmosphere backdrop, grounded setting, recognizable central characters/objects (clear silhouettes, faces, poses, props), motion cues, and soft shadows. Keep SVG compact and fast to emit.
3. Visual style direction: ${STYLE_HINTS[params.style]}
   - If style is "sketch", use warm cream paper background and hand-drawn ink linework + watercolor washes.
   - If style is "diagram", include clean educational callout arrows and concise labels in ${langLabel}.
   - Otherwise, focus on visual storytelling without cluttering with lots of text.
4. NEVER include <script>, <foreignObject>, external image/font URLs, or event attributes.`;

  const userPrompt = `Illustrate this scene faithfully and vividly:\n${params.prompt}`;
  const ai = getSharedAIClient();

  const fetchVectorSvgText = async (): Promise<string | null> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      let heliumTimer: NodeJS.Timeout | null = null;
      try {
        const heliumInteraction = await Promise.race([
          ai.interactions.create({
            model: 'gemini-helium',
            input: userPrompt,
            system_instruction: systemInstruction,
            generation_config: {
              thinking_level: 'minimal',
              temperature: 0.45,
              max_output_tokens: 8192,
            },
            store: false,
          }),
          new Promise<never>((_, reject) => {
            heliumTimer = setTimeout(() => reject(new Error('HELIUM_SVG_TIMEOUT')), 24_000);
          }),
        ]);
        let txt = heliumInteraction.output_text?.trim() || '';
        if (!txt && Array.isArray(heliumInteraction.steps)) {
          const collected: string[] = [];
          for (const step of heliumInteraction.steps) {
            if (step.type === 'model_output') {
              for (const block of (step as any).content ?? []) {
                if (block?.type === 'text' && block.text) {
                  collected.push(String(block.text));
                }
              }
            }
          }
          txt = collected.join('\n').trim();
        }
        const verified = sanitizeGeneratedSvg(txt, width, height);
        if (verified) return verified;
        // Handle slight truncation if <svg started cleanly
        if (/<svg\b/i.test(txt) && !/<\/svg>/i.test(txt)) {
          const repaired = sanitizeGeneratedSvg(`${txt}\n</svg>`, width, height);
          if (repaired) return repaired;
        }
      } catch {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
        }
      } finally {
        if (heliumTimer) clearTimeout(heliumTimer);
      }
    }

    const result = await generateContentWithTextFallback({
      contents: userPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        temperature: 0.45,
        maxOutputTokens: 8192,
      },
      primaryTimeoutMs: 22_000,
      preferFastModel: false,
      operationName: 'ArchiVectorIllustration',
    });
    const fallbackText = result.text || '';
    return (
      sanitizeGeneratedSvg(fallbackText, width, height) ||
      (/<svg\b/i.test(fallbackText) && !/<\/svg>/i.test(fallbackText)
        ? sanitizeGeneratedSvg(`${fallbackText}\n</svg>`, width, height)
        : null)
    );
  };

  const safeSvg = await fetchVectorSvgText();
  if (!safeSvg) {
    throw new GeminiUnavailableError(
      'Не удалось построить иллюстрацию по этому описанию. Попробуйте уточнить сцену.'
    );
  }

  const base64 = Buffer.from(safeSvg, 'utf8').toString('base64');
  const defaultCaption =
    params.lang === 'en'
      ? `Illustration created from your text: ${params.prompt}`
      : params.lang === 'mn'
      ? `Таны текстээр бүтээсэн зураг: ${params.prompt}`
      : `Иллюстрация создана по вашему тексту: ${params.prompt}`;

  return {
    imageDataUrl: `data:image/svg+xml;base64,${base64}`,
    mimeType: 'image/svg+xml',
    caption: defaultCaption,
    prompt: params.prompt,
    aspectRatio: params.aspectRatio,
  };
}

export async function generateArchiDrawing(params: {
  prompt: string;
  aspectRatio?: DrawingAspectRatio;
  style?: DrawingStyle;
  lang?: string;
}): Promise<GeneratedDrawingResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiUnavailableError(
      'Сервис создания изображений сейчас временно недоступен. Попробуйте чуть позже.'
    );
  }

  const startMs = Date.now();
  const cleanPrompt = params.prompt.trim();
  const aspectRatio: DrawingAspectRatio = params.aspectRatio || '1:1';
  const style: DrawingStyle = params.style || 'illustration';
  const ai = getSharedAIClient();

  if (Date.now() < rasterImageCooldownUntil) {
    try {
      const vectorResult = await generateGeminiVectorIllustration({
        prompt: cleanPrompt,
        aspectRatio,
        style,
        lang: params.lang,
      });
      recordAiCallMetric(Date.now() - startMs, true);
      return vectorResult;
    } catch (vecErr: any) {
      recordAiCallMetric(Date.now() - startMs, false);
      if (vecErr instanceof GeminiQuotaExceededError || vecErr instanceof GeminiUnavailableError) {
        throw vecErr;
      }
      throw new GeminiUnavailableError(
        'Не удалось сгенерировать иллюстрацию. Попробуйте уточнить описание или повторить чуть позже.'
      );
    }
  }

  const fullPrompt = `${cleanPrompt}\n\nVisual direction: ${STYLE_HINTS[style]}`;

  try {
    const interaction = await executeGeminiWithResilience(
      () =>
        ai.interactions.create({
          model: 'gemini-3.1-flash-lite-image',
          input: fullPrompt,
          response_format: {
            type: 'image',
            aspect_ratio: aspectRatio,
          },
          store: false,
        }),
      {
        operationName: 'ArchiDrawing',
        timeoutMs: 5_000,
        maxRetries: 0,
      }
    );

    let imageBase64 = interaction.output_image?.data ?? '';
    let mimeType = interaction.output_image?.mime_type || 'image/png';
    const textParts: string[] = [];
    if (interaction.output_text) {
      textParts.push(interaction.output_text.trim());
    }

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of (step as any).content ?? []) {
          if (block.type === 'image' && block.data) {
            if (!imageBase64) {
              imageBase64 = block.data;
              mimeType = block.mime_type || 'image/png';
            }
          } else if (block.type === 'text' && block.text) {
            textParts.push(String(block.text).trim());
          }
        }
      }
    }

    if (imageBase64) {
      recordAiCallMetric(Date.now() - startMs, true);
      const defaultCaption =
        params.lang === 'en'
          ? `Drawing created by Archi (creator: Amarjargal): ${cleanPrompt}`
          : params.lang === 'mn'
          ? `Архигийн зурсан зураг (бүтээгч: Амаржаргал): ${cleanPrompt}`
          : `Рисунок готов — нарисовал Архи (создатель: Амаржаргал): ${cleanPrompt}`;

      return {
        imageDataUrl: `data:${mimeType};base64,${imageBase64}`,
        mimeType,
        caption: textParts.filter(Boolean).join(' ') || defaultCaption,
        prompt: cleanPrompt,
        aspectRatio,
      };
    }

    throw new GeminiUnavailableError('EMPTY_RASTER_IMAGE');
  } catch (rasterErr: any) {
    const cls = classifyGeminiError(rasterErr);
    const canFallbackToVector =
      rasterErr instanceof GeminiQuotaExceededError ||
      rasterErr instanceof GeminiUnavailableError ||
      cls.isZeroLimitPaidModel ||
      cls.isUnavailable ||
      cls.isQuota ||
      cls.isTimeout ||
      Number(rasterErr?.status || 0) === 404 ||
      Number(rasterErr?.status || 0) === 400;

    if (canFallbackToVector) {
      rasterImageCooldownUntil = Date.now() + 30 * 60_000;
      try {
        console.info(
          `[ArchiDrawing] Raster model unavailable (${sanitizeLogMessage(
            String(rasterErr?.message || 'quota')
          )}), using Gemini AI vector illustration synthesis.`
        );
        const vectorResult = await generateGeminiVectorIllustration({
          prompt: cleanPrompt,
          aspectRatio,
          style,
          lang: params.lang,
        });
        recordAiCallMetric(Date.now() - startMs, true);
        return vectorResult;
      } catch (vecErr: any) {
        recordAiCallMetric(Date.now() - startMs, false);
        if (vecErr instanceof GeminiQuotaExceededError || vecErr instanceof GeminiUnavailableError) {
          throw vecErr;
        }
        console.warn('[ArchiVectorIllustration Error]', sanitizeLogMessage(String(vecErr?.message || vecErr)));
        throw new GeminiUnavailableError(
          'Не удалось сгенерировать иллюстрацию. Попробуйте уточнить описание или повторить чуть позже.'
        );
      }
    }

    recordAiCallMetric(Date.now() - startMs, false);
    const msg = rasterErr instanceof Error ? rasterErr.message : String(rasterErr || 'Image generation failed');
    console.warn('[ArchiDrawing Error]', sanitizeLogMessage(msg));
    throw new GeminiUnavailableError(
      'Не удалось сгенерировать рисунок. Попробуйте уточнить описание или повторить чуть позже.'
    );
  }
}

export function prepareTextForSpeech(rawText: string, lang: string = 'ru'): string {
  let text = String(rawText || '');

  // Replace fenced HTML/code blocks cleanly so speech stays natural
  text = text.replace(/```(?:html|htm)[\s\S]*?```/gi, () =>
    lang === 'en'
      ? ' The website code and live preview are ready below. '
      : lang === 'mn'
      ? ' Вэбсайтын код болон урьдчилан харах хэсэг доор бэлэн боллоо. '
      : ' Готовый код сайта и живой предпросмотр показаны в блоке ниже. '
  );
  text = text.replace(/```[\s\S]*?```/g, () =>
    lang === 'en'
      ? ' Code snippet is shown below. '
      : lang === 'mn'
      ? ' Кодын хэсэг доор харагдаж байна. '
      : ' Фрагмент кода приведён в блоке ниже. '
  );

  // Clean LaTeX & markdown formatting while keeping readable words
  text = text
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 на $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'корень из $1')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[*_`>#~|[\]]/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length > 1800) {
    text = text.slice(0, 1795).trim() + '…';
  }
  return text;
}

export async function generateArchiSpeech(params: {
  text: string;
  lang?: string;
  voiceName?: TtsVoiceName;
}): Promise<GeneratedSpeechResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiUnavailableError('Голосовая озвучка сейчас временно недоступна. Попробуйте чуть позже.');
  }

  const startMs = Date.now();
  const spokenText = prepareTextForSpeech(params.text, params.lang || 'ru');
  if (!spokenText) {
    throw new GeminiUnavailableError('Нет текста для озвучки.');
  }

  const voiceName: TtsVoiceName = params.voiceName || 'Charon';
  const style =
    params.lang === 'en'
      ? 'Warm, articulate, intelligent mentor speaking clearly and naturally'
      : params.lang === 'mn'
      ? 'Clear, warm, natural Mongolian educational mentor voice'
      : 'Тёплый, уверенный, живой голос умного наставника с чёткой дикцией на русском языке';

  const ttsAi = getSharedTtsAIClient();

  try {
    const response = await executeGeminiWithResilience(
      () =>
        ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: spokenText,
                  speechMetadata: {
                    style,
                  },
                } as any,
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      {
        operationName: 'ArchiTTS',
        timeoutMs: 35_000,
        maxRetries: 1,
      }
    );

    let base64Audio = '';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if ((part as any).thought) continue;
      if (part.inlineData?.data) {
        base64Audio = part.inlineData.data;
        break;
      }
    }

    if (!base64Audio) {
      recordAiCallMetric(Date.now() - startMs, false);
      throw new GeminiUnavailableError('Не удалось синтезировать речь.');
    }

    recordAiCallMetric(Date.now() - startMs, true);

    return {
      audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
      mimeType: 'audio/wav',
      voiceName,
      spokenText,
    };
  } catch (err) {
    recordAiCallMetric(Date.now() - startMs, false);
    if (err instanceof GeminiQuotaExceededError || err instanceof GeminiUnavailableError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err || 'TTS generation failed');
    console.warn('[ArchiTTS Error]', sanitizeLogMessage(msg));
    throw new GeminiUnavailableError('Не удалось озвучить текст. Попробуйте повторить чуть позже.');
  }
}
