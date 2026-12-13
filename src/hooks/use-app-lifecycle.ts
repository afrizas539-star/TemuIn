import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export interface AppResumeContext {
  previousState: AppStateStatus;
  currentState: AppStateStatus;
  awayDurationMs: number;
}

export interface UseAppLifecycleOptions {
  /**
   * Dipanggil saat aplikasi kembali ke status 'active' dari 'background' atau 'inactive'
   * dan melewati batas cooldown untuk mencegah request backend berulang tanpa alasan.
   */
  onForegroundResume?: (ctx: AppResumeContext) => void | Promise<void>;
  /**
   * Dipanggil saat aplikasi berpindah ke 'background' atau 'inactive'.
   */
  onBackground?: (nextState: AppStateStatus) => void;
  /**
   * Jeda minimal antar pemanggilan onForegroundResume (ms). Default: 15000 (15 detik).
   */
  resumeCooldownMs?: number;
  /**
   * Durasi minimal di luar 'active' sebelum memicu sinkronisasi ulang (ms). Default: 3000 (3 detik).
   */
  minAwayDurationMs?: number;
}

export interface AppLifecycleState {
  appState: AppStateStatus;
  previousAppState: AppStateStatus;
  lastBackgroundAt: Date | null;
  lastActiveAt: Date | null;
}

const DEFAULT_RESUME_COOLDOWN_MS = 15_000;
const DEFAULT_MIN_AWAY_DURATION_MS = 3_000;

/**
 * Evaluasi transisi AppState secara murni (dapat diuji unit test tanpa React runtime).
 */
export function shouldTriggerForegroundSync(params: {
  previousState: AppStateStatus;
  nextState: AppStateStatus;
  awayDurationMs: number;
  msSinceLastSync: number;
  minAwayDurationMs: number;
  resumeCooldownMs: number;
}): boolean {
  const {
    previousState,
    nextState,
    awayDurationMs,
    msSinceLastSync,
    minAwayDurationMs,
    resumeCooldownMs,
  } = params;

  if (nextState !== 'active') return false;
  if (previousState !== 'background' && previousState !== 'inactive') return false;
  if (awayDurationMs < minAwayDurationMs) return false;
  if (msSinceLastSync < resumeCooldownMs) return false;
  return true;
}

/**
 * Hook terpusat untuk memantau siklus hidup aplikasi (active, inactive, background)
 * menggunakan AppState dari react-native dengan pembersihan listener yang aman.
 */
export function useAppLifecycle(options: UseAppLifecycleOptions = {}): AppLifecycleState {
  const {
    onForegroundResume,
    onBackground,
    resumeCooldownMs = DEFAULT_RESUME_COOLDOWN_MS,
    minAwayDurationMs = DEFAULT_MIN_AWAY_DURATION_MS,
  } = options;

  const initialState: AppStateStatus = (AppState.currentState || 'active') as AppStateStatus;

  const [appState, setAppState] = useState<AppStateStatus>(initialState);
  const [previousAppState, setPreviousAppState] = useState<AppStateStatus>(initialState);
  const [lastBackgroundAt, setLastBackgroundAt] = useState<Date | null>(null);
  const [lastActiveAt, setLastActiveAt] = useState<Date | null>(
    initialState === 'active' ? new Date() : null
  );

  const appStateRef = useRef<AppStateStatus>(initialState);
  const awayStartedAtRef = useRef<number | null>(null);
  const lastSyncAtRef = useRef<number>(0);

  const callbacksRef = useRef({
    onForegroundResume,
    onBackground,
    resumeCooldownMs,
    minAwayDurationMs,
  });

  useEffect(() => {
    callbacksRef.current = {
      onForegroundResume,
      onBackground,
      resumeCooldownMs,
      minAwayDurationMs,
    };
  }, [onForegroundResume, onBackground, resumeCooldownMs, minAwayDurationMs]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const prevState = appStateRef.current;
      if (prevState === nextState) {
        return;
      }

      appStateRef.current = nextState;
      setPreviousAppState(prevState);
      setAppState(nextState);

      if (nextState === 'background' || nextState === 'inactive') {
        if (awayStartedAtRef.current === null) {
          awayStartedAtRef.current = Date.now();
        }
        if (nextState === 'background') {
          setLastBackgroundAt(new Date());
        }
        console.log(`[AppLifecycle] App State: ${nextState}`);
        callbacksRef.current.onBackground?.(nextState);
        return;
      }

      if (nextState === 'active') {
        const now = Date.now();
        const awayDurationMs = awayStartedAtRef.current
          ? Math.max(0, now - awayStartedAtRef.current)
          : 0;
        awayStartedAtRef.current = null;
        setLastActiveAt(new Date(now));

        console.log(`[AppLifecycle] App State: active (sebelumnya: ${prevState})`);

        const msSinceLastSync =
          lastSyncAtRef.current === 0 ? Number.MAX_SAFE_INTEGER : now - lastSyncAtRef.current;

        if (
          shouldTriggerForegroundSync({
            previousState: prevState,
            nextState,
            awayDurationMs,
            msSinceLastSync,
            minAwayDurationMs: callbacksRef.current.minAwayDurationMs,
            resumeCooldownMs: callbacksRef.current.resumeCooldownMs,
          })
        ) {
          lastSyncAtRef.current = now;
          Promise.resolve(
            callbacksRef.current.onForegroundResume?.({
              previousState: prevState,
              currentState: nextState,
              awayDurationMs,
            })
          ).catch((err) => {
            console.warn('[AppLifecycle] Error saat sinkronisasi resume:', err);
          });
        }
      }
    });

    return () => {
      subscription.remove();
      if (__DEV__) {
        console.log('[cleanup] AppState listener (useAppLifecycle) dilepas');
      }
    };
  }, []);

  return {
    appState,
    previousAppState,
    lastBackgroundAt,
    lastActiveAt,
  };
}
