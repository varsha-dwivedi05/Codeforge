import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * CodeForge bespoke brand mark:
 * Precision-cut interlocking forge brackets enclosing a verification diamond,
 * styled in the Pearl & Violet / Obsidian & Violet palette.
 */
export function BrandMark({ size = 32, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cf-mark-grad" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6f48d6" />
          <stop offset="100%" stopColor="#a66ee8" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="url(#cf-mark-grad)"
      />
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="9.5"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
      />
      {/* Left forged bracket */}
      <path
        d="M13.5 11L7.5 18L13.5 25"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right forged bracket */}
      <path
        d="M22.5 11L28.5 18L22.5 25"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Center verification diamond */}
      <path
        d="M18 12.2L22.1 18L18 23.8L13.9 18L18 12.2Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <circle cx="18" cy="18" r="1.45" fill="#6f48d6" />
    </svg>
  );
}
