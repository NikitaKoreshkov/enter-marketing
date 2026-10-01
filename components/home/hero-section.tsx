"use client";

import { useRef, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { HERO_HEADLINE_LINES } from "./hero-headline";
import { scrollPageToId } from "@/lib/page-scroll";
import styles from "./hero-section.module.css";

const DestructiveHeadline = dynamic(
  () => import("./destructive-headline").then((mod) => mod.DestructiveHeadline),
  {
    ssr: false,
    loading: () => (
      <h1 className={styles.title}>
        <span className={styles.titleMeasure}>
          {HERO_HEADLINE_LINES.join("\n")}
        </span>
      </h1>
    ),
  },
);

const ease = [0.22, 1, 0.36, 1] as const;

function scrollToNextSection() {
  const hero = document.querySelector('[data-hero-section="true"]');
  const next = hero?.nextElementSibling;
  
  // Используем плавный скролл через Lenis если доступен
  if ((window as any).lenisSmoothScrollTo) {
    if (next instanceof HTMLElement && next.id) {
      (window as any).lenisSmoothScrollTo(`#${next.id}`, { duration: 1.5 });
      return;
    }
  }
  
  if (next instanceof HTMLElement && next.id) {
    scrollPageToId(next.id);
    return;
  }
  if (next instanceof HTMLElement) {
    const scroller = document.getElementById("page-content");
    if (!scroller) {
      next.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const top =
      next.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop;
    scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }
}

export function HeroSection() {
  const heroRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || typeof window === "undefined") return;

    import("gsap").then(({ default: gsap }) => {
      import("gsap/ScrollTrigger").then(() => {
        const video = document.querySelector(".hero .video") as HTMLElement;
        const title = document.querySelector(".hero .title");
        const pre = document.querySelector(".hero .pre") as HTMLElement;
        const lead = document.querySelector(".hero .lead") as HTMLElement;
        const btn = document.querySelector(".hero .actions") as HTMLElement;

        // Video subtle zoom
        if (video) {
          gsap.to(video, {
            scale: 1.05,
            duration: 2,
            ease: "power1.out",
          });
        }

        // Stagger reveal
        if (pre && lead && title && btn) {
          gsap.fromTo([pre, lead, title, btn],
            { opacity: 0, y: 40 },
            {
              opacity: 1,
              y: 0,
              duration: 1.1,
              stagger: 0.15,
              ease: "power3.out",
              delay: 0.3,
            }
          );
        }
      });
    });
  }, [reduce]);

  return (
    <section className={styles.hero} aria-label="Главный экран" data-hero-section="true" ref={heroRef}>
      <div className={styles.frame}>
        <div className={styles.media}>
          <video
            className={styles.video}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/hero-showreel.jpg"
            fetchPriority="low"
            aria-hidden
            data-scale-down
          >
            <source src="/hero-showreel.mp4" type="video/mp4" />
          </video>

          <div className={styles.shade} aria-hidden />
          <div className={styles.vignette} aria-hidden />
          <div className={styles.bottomFade} aria-hidden />
          <div className={styles.readability} aria-hidden />

          <div className={styles.content}>
            <motion.div
              className={styles.copy}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease }}
            >
              <p className={styles.pre}>LUNO — digital-агентство полного цикла</p>

              <DestructiveHeadline />

              <p className={styles.lead}>
                От аккаунта до приложения — одна команда.
              </p>

              <div className={styles.actions}>
                <a
                  href="#contact"
                  className={styles.btnPrimary}
                  onClick={(event) => {
                    event.preventDefault();
                    scrollPageToId("contact");
                  }}
                >
                  Обсудить проект
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <motion.button
        type="button"
        className={styles.scrollCue}
        onClick={scrollToNextSection}
        aria-label="Листайте дальше"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease, delay: reduce ? 0 : 1.35 }}
      >
        <span className={styles.scrollText}>Листайте дальше</span>
        <span className={styles.scrollTrack} aria-hidden>
          <span className={styles.scrollPulse} />
        </span>
      </motion.button>
    </section>
  );
}
