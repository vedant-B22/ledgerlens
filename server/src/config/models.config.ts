/**
 * Single centralized config for all Gemini & Nano Banana model names.
 * Swap any model here or override via environment variables.
 */
export const MODELS = {
  VISION: process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash',
  AUDIO: process.env.GEMINI_AUDIO_MODEL || 'gemini-2.5-flash',
  REASONING: process.env.GEMINI_REASONING_MODEL || 'gemini-2.5-flash',
  BRIEFING: process.env.GEMINI_BRIEFING_MODEL || 'gemini-2.5-flash',
  IMAGE: process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image',
} as const;
