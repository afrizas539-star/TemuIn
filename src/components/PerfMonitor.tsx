//
import React, { Profiler, ProfilerOnRenderCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  isPerfBeforeMode,
  isPerfMonitoringEnabled,
  togglePerfMode,
  usePerfBeforeMode,
} from '@/hooks/use-render-count';

/**
 * Overlay kecil dev-only untuk memantau FPS secara real-time menggunakan requestAnimationFrame
 * dan tombol toggle optimasi langsung di layar (tanpa teks BEFORE/AFTER di sebelah FPS).
 * Tidak dirender pada build produksi kecuali EXPO_PUBLIC_PERF_DEBUG=true.
 */
export const PerfMonitor: React.FC = () => {
  const enabled = isPerfMonitoringEnabled();
  const isBeforeMode = usePerfBeforeMode();
  const insets = useSafeAreaInsets();
  const [fps, setFps] = useState<number>(60);
  const frameCountRef = useRef(0);
  const lastSampleTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let rafId = 0;
    frameCountRef.current = 0;
    lastSampleTimeRef.current = Date.now();

    const measureFrame = () => {
      frameCountRef.current += 1;
      const now = Date.now();
      const elapsedMs = now - lastSampleTimeRef.current;

      if (elapsedMs >= 1000) {
        const calculatedFps = Math.round((frameCountRef.current * 1000) / elapsedMs);
        setFps(calculatedFps);
        frameCountRef.current = 0;
        lastSampleTimeRef.current = now;
      }

      rafId = requestAnimationFrame(measureFrame);
    };

    rafId = requestAnimationFrame(measureFrame);

    return () => {
      cancelAnimationFrame(rafId);
      console.log('[cleanup] PerfMonitor requestAnimationFrame dilepas');
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  const badgeColor = fps >= 50 ? '#15803D' : fps >= 35 ? '#B45309' : '#B91C1C';
  const isOptimized = !isBeforeMode;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlayContainer,
        {
          top: Math.max(insets.top, 12) + 4,
        },
      ]}
    >
      <View pointerEvents="none" style={[styles.badge, { borderColor: badgeColor }]}>
        <View style={[styles.dot, { backgroundColor: badgeColor }]} />
        <Text style={styles.fpsText}>{fps} FPS</Text>
      </View>

      <TouchableOpacity
        onPress={togglePerfMode}
        activeOpacity={0.75}
        style={[
          styles.optBtn,
          { borderColor: isOptimized ? '#15803D' : '#64748B' },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Toggle mode optimasi performa"
      >
        <View
          style={[
            styles.dot,
            { backgroundColor: isOptimized ? '#22C55E' : '#94A3B8' },
          ]}
        />
        <Text style={styles.optBtnText}>Optimasi</Text>
      </TouchableOpacity>
    </View>
  );
};

interface DevProfilerProps {
  id: string;
  children: React.ReactNode;
}

const handleProfilerRender: ProfilerOnRenderCallback = (
  id,
  phase,
  actualDuration,
  baseDuration
) => {
  if (!isPerfMonitoringEnabled()) {
    return;
  }
  const modeTag = isPerfBeforeMode() ? 'BEFORE' : 'AFTER';
  console.log(
    `[PerfProfiler][${modeTag}] ${id} (${phase}) actual=${actualDuration.toFixed(2)}ms base=${baseDuration.toFixed(2)}ms`
  );
};

/**
 * Pembungkus React.Profiler khusus dev-only untuk mencatat durasi render komponen uji.
 */
export const DevProfiler: React.FC<DevProfilerProps> = ({ id, children }) => {
  if (!isPerfMonitoringEnabled()) {
    return <>{children}</>;
  }

  return (
    <Profiler id={id} onRender={handleProfilerRender}>
      {children}
    </Profiler>
  );
};

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    right: 12,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 5,
  },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17, 24, 39, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    gap: 5,
  },
  optBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  fpsText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
