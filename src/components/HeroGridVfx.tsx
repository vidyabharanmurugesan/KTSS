import React from 'react';

export const HeroGridVfx: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-6 -top-10 -bottom-6 overflow-hidden opacity-75 dark:opacity-90"
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 1200 460"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle static architectural bus lines */}
        <path
          d="M80 120H360L420 180H780L840 120H1120"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/70 dark:text-zinc-800/80"
        />
        <path
          d="M40 280H300L350 230H700L760 290H1160"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/55 dark:text-zinc-800/70"
        />
        <path
          d="M520 40V180M940 60V290"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/50 dark:text-zinc-800/60"
        />

        {/* Animated cobalt signal pulses gliding along system pathways */}
        <path
          d="M80 120H360L420 180H780L840 120H1120"
          stroke="url(#kaino-signal-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-vfx-signal"
        />
        <path
          d="M1160 290H760L700 230H350L300 280H40"
          stroke="url(#kaino-signal-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-vfx-signal-delayed"
        />
        <path
          d="M940 60V290"
          stroke="url(#kaino-signal-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="animate-vfx-signal-slow"
        />

        {/* Quiet architectural junction nodes */}
        <circle cx="420" cy="180" r="3" className="fill-blue-700/45 dark:fill-blue-400/55" />
        <circle cx="780" cy="180" r="3" className="fill-blue-700/35 dark:fill-blue-400/45" />
        <circle cx="700" cy="230" r="3" className="fill-blue-700/40 dark:fill-blue-400/50" />
        <circle cx="940" cy="290" r="2.5" className="fill-blue-700/35 dark:fill-blue-400/45" />

        <defs>
          <linearGradient id="kaino-signal-grad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
