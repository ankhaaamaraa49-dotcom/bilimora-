import { getGeminiApiKey } from '../config/env.ts';
import {
  executeGeminiWithResilience,
  GeminiQuotaExceededError,
  GeminiUnavailableError,
  sanitizeLogMessage,
} from '../geminiResilience.ts';
import { getSharedAIClient, getSharedTtsAIClient, recordAiCallMetric } from './aiClient.ts';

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

  const fullPrompt = `${cleanPrompt}\n\nVisual direction: ${STYLE_HINTS[style]}`;

  try {
    const response = await executeGeminiWithResilience(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite-image',
          contents: {
            parts: [{ text: fullPrompt }],
          },
          config: {
            imageConfig: {
              aspectRatio,
            },
          },
        }),
      {
        operationName: 'ArchiDrawing',
        timeoutMs: 60_000,
        maxRetries: 1,
      }
    );

    let imageBase64 = '';
    let mimeType = 'image/png';
    const textParts: string[] = [];

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if ((part as any).thought) continue;
      if (part.inlineData?.data) {
        if (!imageBase64) {
          imageBase64 = part.inlineData.data;
          mimeType = part.inlineData.mimeType ?? 'image/png';
        }
      } else if (part.text) {
        textParts.push(part.text.trim());
      }
    }

    if (!imageBase64) {
      recordAiCallMetric(Date.now() - startMs, false);
      throw new GeminiUnavailableError(
        'Модель не вернула изображение. Попробуйте уточнить или переформулировать описание рисунка.'
      );
    }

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
  } catch (err) {
    recordAiCallMetric(Date.now() - startMs, false);
    if (err instanceof GeminiQuotaExceededError || err instanceof GeminiUnavailableError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err || 'Image generation failed');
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
