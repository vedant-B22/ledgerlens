import { GoogleGenAI } from '@google/genai';
import { env, isGeminiConfigured } from '../config/env.js';

let client: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return client;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function callGeminiWithRetry<T>(
  operation: (ai: GoogleGenAI) => Promise<T>,
  options: { timeoutMs?: number; demoMode?: boolean } = {}
): Promise<{ data: T | null; fallbackReason?: string }> {
  if (options.demoMode) {
    return { data: null, fallbackReason: 'Demo Mode is active (using cached sample AI response).' };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      data: null,
      fallbackReason: 'GEMINI_API_KEY is not configured. Showing sample AI response so you can test the flow.',
    };
  }

  const timeoutMs = options.timeoutMs ?? 25000;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await withTimeout(operation(ai), timeoutMs);
      return { data: result };
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini] Attempt ${attempt + 1} failed:`, err);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 700));
      }
    }
  }

  const msg = lastError instanceof Error ? lastError.message : 'AI service unavailable';
  return {
    data: null,
    fallbackReason: `Gemini is temporarily unavailable (${msg.slice(0, 80)}). Showing sample response.`,
  };
}
