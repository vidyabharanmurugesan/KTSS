import React from 'react';

export const LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-12_at_5.53.16_PM_37e5163f.jpeg';

interface BrandLogoProps {
  sizeClass?: string;
  className?: string;
  alt?: string;
}

/**
 * Circular cropped emblem displaying the official KAINO cobalt "K" mark
 * cleanly edge-to-edge without any white halo in light or dark mode.
 */
export const BrandLogoMark: React.FC<BrandLogoProps> = ({
  sizeClass = 'h-8 w-8',
  className = '',
  alt = 'KAINO TECH SOFTWARE SOLUTION logo',
}) => {
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-[#154ff5] ${sizeClass} ${className}`}
    >
      <img
        src={LOGO_SRC}
        alt={alt}
        draggable={false}
        className="pointer-events-none absolute -top-[5.2%] -left-[29%] h-[158%] w-[158%] max-w-none select-none"
      />
    </span>
  );
};
