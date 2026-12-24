import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseAnonKey.includes('your-supabase-anon-key');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface EdgeFunctionResult<T> {
  data: T | null;
  errorCode: string | null;
  errorDetails?: unknown;
  status: number;
}

export async function invokeEdgeFunction<T>(
  functionName: string,
  payload: Record<string, unknown>,
  accessToken?: string | null
): Promise<EdgeFunctionResult<T>> {
  if (!isSupabaseConfigured) {
    return {
      data: null,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      status: 503,
    };
  }

  const endpoint = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/${functionName}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: supabaseAnonKey,
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? globalThis.setTimeout(() => controller.abort(), 15000)
    : null;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller?.signal,
    });

    const parsed = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        data: null,
        errorCode: (parsed && typeof parsed.errorCode === 'string' ? parsed.errorCode : 'REQUEST_FAILED'),
        errorDetails: parsed,
        status: response.status,
      };
    }

    return {
      data: parsed as T,
      errorCode: null,
      status: response.status,
    };
  } catch {
    return {
      data: null,
      errorCode: 'NETWORK_ERROR',
      status: 0,
    };
  } finally {
    if (timeoutId !== null) {
      globalThis.clearTimeout(timeoutId);
    }
  }
}
