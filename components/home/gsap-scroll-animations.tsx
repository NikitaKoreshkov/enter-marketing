"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface GSAPScrollAnimationsProps {
  children: React.ReactNode;
  sectionId: string;
}

export function GSAPScrollAnimations({ children, sectionId }: GSAPScrollAnimationsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!ref.current || typeof window === "undefined") return;

    const section = ref.current.closest(`#${sectionId}`) || ref.current;

    // Animate all headings with premium stagger
    const headings = section.querySelectorAll("h2, h3, .heading");
    gsap.from(headings, {
      opacity: 0,
      y: 60,
      scale: 0.95,
      duration: 1.2,
      stagger: 0.15,
      ease: "power3.out",
      scrollTrigger: {
        trigger: section,
        start: "top 70%",
        end: "bottom 35%",
        toggleActions: "play none none reverse",
        once: true,
        markers: false,
      },
    });

    // Animate all p labels with subtle fade up
    const labels = section.querySelectorAll(".label");
    gsap.from(labels, {
      opacity: 0,
      y: 30,
      duration: 0.9,
      ease: "power2.out",
      scrollTrigger: {
        trigger: section,
        start: "top 75%",
        once: true,
        markers: false,
      },
    });

  }, { scope: ref });

  return <div ref={ref}>{children}</div>;
}
