"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Lightweight, GPU-accelerated 3D pointer-tilt card with subtle specular sheen.
 * Falls back cleanly to a flat card on reduced-motion preferences.
 */
export function TiltCard({ children, className = "", maxTilt = 4.5 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [sheen, setSheen] = useState({ x: 50, y: 50, active: false });

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 180, damping: 22, mass: 0.5 });
  const smoothY = useSpring(rawY, { stiffness: 180, damping: 22, mass: 0.5 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], prefersReduced ? [0, 0] : [-maxTilt, maxTilt]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], prefersReduced ? [0, 0] : [maxTilt, -maxTilt]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
    setSheen({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  const onLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setSheen((prev) => ({ ...prev, active: false }));
  };

  return (
    <div style={{ perspective: "900px" }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={`relative overflow-hidden h-full ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
          style={{
            opacity: sheen.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${sheen.x}% ${sheen.y}%, rgba(166, 110, 232, 0.13), transparent 65%)`,
          }}
        />
        <div className="relative z-20 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
