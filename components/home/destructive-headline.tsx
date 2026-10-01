"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { HERO_HEADLINE_LINES } from "./hero-headline";
import { whenIdle } from "@/lib/perf/schedule";
import styles from "./hero-section.module.css";

const HEADLINE = HERO_HEADLINE_LINES.join("\n");

export function DestructiveHeadline() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || reduceMotion) return;
    if (typeof navigator === "undefined" || !("gpu" in navigator)) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;

    const start = () => {
      if (cancelled) return;
      void import("./destructive-headline-scene")
        .then(({ mountDestructiveHeadline }) => {
          if (cancelled || !hostRef.current || !canvasRef.current) return;
          return mountDestructiveHeadline({
            canvas: canvasRef.current,
            host: hostRef.current,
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
          console.error("Headline destruction failed", error);
        });
    };

    const cancelIdle = whenIdle(start, 120);

    return () => {
      cancelled = true;
      cancelIdle();
      dispose?.();
    };
  }, [reduceMotion]);

  return (
    <h1 className={styles.title}>
      <span
        className={
          ready ? styles.titleMeasureShader : styles.titleMeasure
        }
      >
        {HEADLINE}
      </span>
      <div
        ref={hostRef}
        className={styles.titleShader}
        aria-hidden
        style={{ opacity: ready ? 1 : 0 }}
      >
        <canvas ref={canvasRef} className={styles.titleCanvas} />
      </div>
    </h1>
  );
}
