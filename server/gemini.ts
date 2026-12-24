import { GoogleGenAI } from '@google/genai';
import { deduplicateSources } from '../src/utils/verification';
import type { SourceLink } from '../src/types/news';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error('GEMINI_API_KEY is not configured in server secrets.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

interface AnnotationLike {
  type?: string;
  url?: string;
  title?: string;
}

interface ContentBlockLike {
  type?: string;
  text?: string;
  annotations?: AnnotationLike[];
}

interface StepLike {
  type?: string;
  content?: ContentBlockLike[];
}

/**
 * Extracts verified web citations from interaction model_output steps.
 */
export function extractUrlCitations(interaction: { steps?: unknown[] }): SourceLink[] {
  const rawSources: Array<{ url: string; title?: string }> = [];
  const steps = Array.isArray(interaction.steps) ? (interaction.steps as StepLike[]) : [];

  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && ann.url.trim()) {
              rawSources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }

  return deduplicateSources(rawSources);
}

/**
 * Retries transient upstream failures once with short backoff (never retries 429 quota limits).
 */
export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      const status = (error as { status?: number; statusCode?: number })?.status
        ?? (error as { statusCode?: number })?.statusCode;
      if (status === 429 || msg.includes('resource_exhausted') || msg.includes('quota')) {
        break;
      }
      const isTransient =
        msg.includes('timeout') ||
        msg.includes('503') ||
        msg.includes('502') ||
        msg.includes('econnreset') ||
        msg.includes('unavailable');
      if (!isTransient || attempt === maxAttempts - 1) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

/**
 * Maps SDK/upstream errors into clean HTTP status codes and user-facing messages.
 */
export function mapApiError(error: unknown): { status: number; message: string } {
  const customStatus = (error as { statusCode?: number; status?: number })?.statusCode
    ?? (error as { status?: number })?.status;
  const rawMessage = error instanceof Error ? error.message : 'Unexpected server error.';
  const lower = rawMessage.toLowerCase();

  if (customStatus === 503 || lower.includes('gemini_api_key is not configured')) {
    return {
      status: 503,
      message: 'The AI drafting key is missing. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || customStatus === 403) {
    return {
      status: 403,
      message: 'The attached API key was rejected. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || customStatus === 429) {
    return {
      status: 429,
      message: 'The attached Gemini API key reached its request quota. Live news crawling and verification still work without quota—to unlock AI draft generation right away, wait a moment or attach a billing-enabled key in Settings > Secrets.',
    };
  }
  return {
    status: typeof customStatus === 'number' && customStatus >= 400 && customStatus < 600 ? customStatus : 500,
    message: rawMessage.slice(0, 260),
  };
}
