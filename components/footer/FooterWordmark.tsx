"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LunoLogo } from "@/components/brand/luno-logo";
import { prefersReducedMotion } from "@/lib/perf/deviceTier";
import { observeOnce } from "@/lib/perf/schedule";
import styles from "./FooterWordmark.module.css";

export function FooterWordmark({ children }: { children?: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const logo = logoRef.current;
    const canvas = canvasRef.current;
    if (!stage || !logo || !canvas || prefersReducedMotion()) return;
    if (typeof navigator === "undefined" || !("gpu" in navigator)) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;

    const start = () => {
      if (cancelled) return;
      void import("./hologram-wordmark-scene")
        .then(({ mountHologramWordmark }) => {
          if (
            cancelled ||
            !stageRef.current ||
            !logoRef.current ||
            !canvasRef.current
          ) {
            return;
          }
          return mountHologramWordmark({
            canvas: canvasRef.current,
            host: stageRef.current,
            logoHost: logoRef.current,
            onReady: () => {
              if (!cancelled) setReady(true);
            },
          });
        })
        .then((cleanup) => {
          if (!cleanup) return;
          if (cancelled) cleanup();
          else dispose = cleanup;
        })
        .catch((error) => {
          console.error("Hologram wordmark failed", error);
        });
    };

    const stopObserving = observeOnce(stage, start, "800px 0px");

    return () => {
      cancelled = true;
      stopObserving();
      dispose?.();
    };
  }, []);

  return (
    <div
      ref={stageRef}
      className={`${styles.stage}${ready ? ` ${styles.live}` : ""}`}
    >
      <canvas ref={canvasRef} className={styles.stageCanvas} aria-hidden />
      {children}
      <div ref={logoRef} className={styles.logoHost} aria-hidden>
        <LunoLogo className={styles.markBase} />
      </div>
    </div>
  );
}
