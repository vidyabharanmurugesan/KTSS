import React from 'react';
import {LOGO_SRC} from './BrandLogo';

export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Crisp architectural hairline grid fading smoothly toward page edges */}
      <div className="vfx-grid-bg absolute inset-0" />

      {/* Subtle drifting atmospheric light wash — cobalt primary */}
      <div className="animate-vfx-drift-a absolute -top-44 left-1/2 h-[540px] w-[760px] -translate-x-1/2 rounded-full bg-blue-600/[0.08] blur-[110px] dark:bg-blue-600/[0.14]" />

      {/* Secondary offset cool-slate glow for spatial depth */}
      <div className="animate-vfx-drift-b absolute top-64 -right-40 h-[420px] w-[420px] rounded-full bg-sky-500/[0.06] blur-[100px] dark:bg-indigo-500/[0.10]" />

      {/* Full KAINO TECH SOFTWARE SOLUTION background watermark (unclipped in light & dark themes) */}
      <div className="absolute inset-0 flex items-center justify-center p-8">
        <img
          src={LOGO_SRC}
          alt=""
          draggable={false}
          className="animate-vfx-drift-b h-auto w-[min(76vw,64vh,520px)] max-h-[72vh] object-contain opacity-[0.075] mix-blend-multiply transition-opacity duration-300 dark:opacity-[0.08] dark:grayscale dark:invert dark:mix-blend-screen"
        />
      </div>
    </div>
  );
};
