import { useCallback, useEffect, useRef, useState } from 'react';

export type HealthStatus = 'idle' | 'checking' | 'healthy' | 'offline' | 'recovering';

export interface HealthCheckResponse {
  ok: boolean;
  status?: number;
  error?: string;
  aborted?: boolean;
}

export interface HealthCheckState {
  status: HealthStatus;
  isRetrying: boolean;
  lastError: string | null;
  lastCheckedAt: number | null;
}

export interface UseHealthCheckOptions {
  baseUrl?: string;
  enabled?: boolean;
  intervalMs?: number;
  timeoutMs?: number;
  checkOnMount?: boolean;
}

export interface HealthCheckControllerOptions {
  baseUrl?: string;
  intervalMs?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  onStateChange: (state: HealthCheckState) => void;
}

const DEFAULT_INTERVAL_MS = 30_000;
const DEFAULT_TIMEOUT_MS = 5_000;

export function buildHealthUrl(baseUrl = ''): string {
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  return `${normalized}/api/health`;
}

export async function checkBackendHealth(
  baseUrl = '',
  options?: { timeoutMs?: number; signal?: AbortSignal; fetchImpl?: typeof fetch }
): Promise<HealthCheckResponse> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      return { ok: false, aborted: true };
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(buildHealthUrl(baseUrl), {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.ok) {
      return { ok: true, status: response.status };
    }

    return {
      ok: false,
      status: response.status,
      error: `Health check failed with HTTP ${response.status}.`,
    };
  } catch (err) {
    if (timedOut) {
      return { ok: false, error: 'Health check request timed out.' };
    }
    if (options?.signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      return { ok: false, aborted: true };
    }
    const message = err instanceof Error && err.message ? err.message : 'Network connection failed.';
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeoutId);
    options?.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function createHealthCheckController(options: HealthCheckControllerOptions) {
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let baseUrl = options.baseUrl ?? '';
  let destroyed = false;
  let inFlight: AbortController | null = null;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  let state: HealthCheckState = {
    status: 'idle',
    isRetrying: false,
    lastError: null,
    lastCheckedAt: null,
  };

  const emit = (next: HealthCheckState) => {
    if (destroyed) return;
    if (
      state.status === next.status &&
      state.isRetrying === next.isRetrying &&
      state.lastError === next.lastError &&
      state.lastCheckedAt === next.lastCheckedAt
    ) {
      return;
    }
    state = next;
    options.onStateChange(state);
  };

  const clearScheduled = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const scheduleNext = () => {
    clearScheduled();
    if (destroyed) return;
    timerId = setTimeout(() => {
      timerId = null;
      void runCheck(false);
    }, intervalMs);
  };

  const runCheck = async (isManual: boolean): Promise<boolean> => {
    if (destroyed) return false;
    // Prevent overlapping scheduled polls and duplicate manual retries.
    if (inFlight) return false;

    clearScheduled();
    const controller = new AbortController();
    inFlight = controller;

    const nextStatus: HealthStatus =
      state.status === 'offline' ? 'recovering' : 'checking';

    emit({
      ...state,
      status: isManual ? nextStatus : state.status === 'idle' ? 'checking' : state.status,
      isRetrying: isManual,
    });

    try {
      const result = await checkBackendHealth(baseUrl, {
        timeoutMs,
        signal: controller.signal,
        fetchImpl: options.fetchImpl,
      });

      if (destroyed || controller.signal.aborted || result.aborted) {
        return false;
      }

      const checkedAt = Date.now();
      if (result.ok) {
        emit({
          status: 'healthy',
          isRetrying: false,
          lastError: null,
          lastCheckedAt: checkedAt,
        });
        return true;
      }

      emit({
        status: 'offline',
        isRetrying: false,
        lastError: result.error ?? 'Backend service is unavailable.',
        lastCheckedAt: checkedAt,
      });
      return false;
    } finally {
      if (inFlight === controller) {
        inFlight = null;
      }
      if (!destroyed) {
        scheduleNext();
      }
    }
  };

  return {
    getState: () => state,
    setBaseUrl: (nextBaseUrl: string) => {
      baseUrl = nextBaseUrl;
    },
    start: (checkImmediately = true) => {
      destroyed = false;
      if (checkImmediately) {
        void runCheck(false);
      } else {
        scheduleNext();
      }
    },
    retry: () => runCheck(true),
    stop: () => {
      destroyed = true;
      clearScheduled();
      inFlight?.abort();
      inFlight = null;
    },
  };
}

export function useHealthCheck(options: UseHealthCheckOptions = {}) {
  const {
    baseUrl = '',
    enabled = true,
    intervalMs = DEFAULT_INTERVAL_MS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    checkOnMount = true,
  } = options;

  const [state, setState] = useState<HealthCheckState>({
    status: 'idle',
    isRetrying: false,
    lastError: null,
    lastCheckedAt: null,
  });

  const controllerRef = useRef<ReturnType<typeof createHealthCheckController> | null>(null);

  useEffect(() => {
    if (!enabled) {
      controllerRef.current?.stop();
      controllerRef.current = null;
      setState({
        status: 'idle',
        isRetrying: false,
        lastError: null,
        lastCheckedAt: null,
      });
      return;
    }

    const controller = createHealthCheckController({
      baseUrl,
      intervalMs,
      timeoutMs,
      onStateChange: setState,
    });
    controllerRef.current = controller;
    controller.start(checkOnMount);

    return () => {
      controller.stop();
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [baseUrl, enabled, intervalMs, timeoutMs, checkOnMount]);

  const retry = useCallback(() => {
    if (!controllerRef.current) return Promise.resolve(false);
    return controllerRef.current.retry();
  }, []);

  const isOffline = state.status === 'offline' || (state.status === 'recovering' && state.lastError !== null);
  const isHealthy = state.status === 'healthy';

  return {
    ...state,
    isOffline,
    isHealthy,
    retry,
  };
}
