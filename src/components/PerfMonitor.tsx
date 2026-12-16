import React, { Profiler, ProfilerOnRenderCallback } from 'react';

import {
  isPerfBeforeMode,
  isPerfMonitoringEnabled,
} from '@/hooks/use-render-count';

/**
 * Overlay FPS dan tombol Optimasi dinonaktifkan agar tampilan aplikasi bersih.
 * DevProfiler tetap tersedia untuk logging performa internal dev-only.
 */
export const PerfMonitor: React.FC = () => {
  return null;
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
