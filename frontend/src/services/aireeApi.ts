
import type {
  BackendStatusResponse,
  ChatRequest,
  ChatResponse,
} from '../types/airee';

export const DEFAULT_BACKEND_URL = '/api';

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();

  if (!trimmed) return DEFAULT_BACKEND_URL;

  return trimmed.replace(/\/+$/, '');
}

export class AireeApiError extends Error {
  public readonly statusCode?: number;
  public readonly isNetworkError: boolean;
  public readonly isCorsLikely: boolean;

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      isNetworkError?: boolean;
      isCorsLikely?: boolean;
    }
  ) {
    super(message);

    this.name = 'AireeApiError';
    this.statusCode = options?.statusCode;
    this.isNetworkError = Boolean(options?.isNetworkError);
    this.isCorsLikely = Boolean(options?.isCorsLikely);
  }
}

export interface ApiResult<T> {
  data: T;
  latencyMs: number;
  url: string;
}

function buildUrl(baseUrl: string, path: string): string {
  const normalized = normalizeBaseUrl(baseUrl);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  return `${normalized}${cleanPath}`;
}

function isCrossOriginDirectUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;

  try {
    return new URL(url).origin !== window.location.origin;
  } catch {
    return false;
  }
}

async function requestJson<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit,
  timeoutMs = 15000
): Promise<ApiResult<T>> {
  const url = buildUrl(baseUrl, path);
  const controller = new AbortController();

  const timeoutId = window.setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });

    const latencyMs = Math.round(
      performance.now() - startedAt
    );

    if (!response.ok) {
      let detail = `HTTP ${response.status} ${response.statusText}`;

      try {
        const text = await response.text();

        if (text) {
          detail = `${detail}: ${text.slice(0, 220)}`;
        }
      } catch {
        // Ignore response parsing errors
      }

      throw new AireeApiError(detail, {
        statusCode: response.status,
      });
    }

    const data = (await response.json()) as T;

    return {
      data,
      latencyMs,
      url,
    };
  } catch (err) {
    if (err instanceof AireeApiError) {
      throw err;
    }

    if (
      err instanceof DOMException &&
      err.name === 'AbortError'
    ) {
      throw new AireeApiError(
        `Request timed out after ${Math.round(
          timeoutMs / 1000
        )}s (${url}).`,
        { isNetworkError: true }
      );
    }

    const corsLikely = isCrossOriginDirectUrl(url);

    throw new AireeApiError(
      corsLikely
        ? `Unable to reach ${url}. Verify FastAPI is running and CORS is enabled, or use "/api" with the Vite proxy.`
        : `Unable to reach backend at ${url}. Ensure FastAPI is running and the proxy target is correct.`,
      {
        isNetworkError: true,
        isCorsLikely: corsLikely,
      }
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const aireeApi = {
  getStatus(
    baseUrl: string
  ): Promise<ApiResult<BackendStatusResponse>> {
    return requestJson<BackendStatusResponse>(
      baseUrl,
      '/status',
      { method: 'GET' },
      8000
    );
  },

  sendChat(
    baseUrl: string,
    message: string
  ): Promise<ApiResult<ChatResponse>> {
    const body: ChatRequest = { message };

    return requestJson<ChatResponse>(
      baseUrl,
      '/chat',
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      90000
    );
  },
};
