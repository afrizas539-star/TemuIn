import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * Mengecek apakah alat ukur performa dev aktif.
 * Aktif hanya di mode __DEV__ atau jika EXPO_PUBLIC_PERF_DEBUG=true.
 */
export function isPerfMonitoringEnabled(): boolean {
  return __DEV__ || process.env.EXPO_PUBLIC_PERF_DEBUG === 'true';
}

// Store ringan dev-only untuk toggle mode before/after secara langsung lewat tombol UI
let _isBeforeMode = process.env.EXPO_PUBLIC_PERF_MODE === 'before';
const _perfModeListeners = new Set<() => void>();

function subscribePerfMode(listener: () => void): () => void {
  _perfModeListeners.add(listener);
  return () => {
    _perfModeListeners.delete(listener);
  };
}

function getPerfBeforeModeSnapshot(): boolean {
  return isPerfMonitoringEnabled() && _isBeforeMode;
}

/**
 * Mode demo "before" (aktif saat dev jika EXPO_PUBLIC_PERF_MODE=before atau ditoggle via tombol UI).
 */
export function isPerfBeforeMode(): boolean {
  return getPerfBeforeModeSnapshot();
}

/**
 * Hook reaktif untuk memantau mode optimasi di komponen.
 */
export function usePerfBeforeMode(): boolean {
  return useSyncExternalStore(
    subscribePerfMode,
    getPerfBeforeModeSnapshot,
    getPerfBeforeModeSnapshot
  );
}

/**
 * Mengubah status optimasi secara langsung tanpa restart Metro, dan mencatat ke terminal.
 */
export function togglePerfMode(): boolean {
  _isBeforeMode = !_isBeforeMode;
  if (isPerfMonitoringEnabled()) {
    console.log(
      `[PerfMode] Optimasi ${_isBeforeMode ? 'NONAKTIF (mode BEFORE)' : 'AKTIF (mode AFTER)'}`
    );
  }
  _perfModeListeners.forEach((listener) => listener());
  return !_isBeforeMode;
}

/**
 * Hook pencacah render khusus mode dev.
 * Mencatat jumlah render setiap komponen untuk mengidentifikasi re-render berlebihan.
 */
export function useRenderCount(componentName: string): void {
  const renderCountRef = useRef(0);

  useEffect(() => {
    renderCountRef.current += 1;
    if (!isPerfMonitoringEnabled()) {
      return;
    }
    const modeTag = _isBeforeMode ? 'BEFORE' : 'AFTER';
    console.log(`[PerfRender][${modeTag}] ${componentName} render ke-${renderCountRef.current}`);
  });
}
