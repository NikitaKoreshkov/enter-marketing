"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger);

export function usePremiumScroll() {
  const sectionsRef = useRef<NodeListOf<Element>>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    sectionsRef.current = document.querySelectorAll("section[data-animate]");

    // Parallax for all panels with premium ease
    sectionsRef.current.forEach((section) => {
      const panels = section.querySelectorAll("[data-parallax]");
      panels.forEach((panel) => {
        gsap.to(panel, {
          y: -50,
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1,
            markers: false,
          },
        });
      });
    });

    // Stagger reveal for items within sections
    sectionsRef.current.forEach((section) => {
      const staggerItems = section.querySelectorAll("[data-stagger]");
      if (staggerItems.length > 0) {
        gsap.from(staggerItems, {
          opacity: 0,
          y: 60,
          scale: 0.95,
          duration: 1.2,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 75%",
            end: "bottom 25%",
            toggleActions: "play none none reverse",
            once: true,
            markers: false,
          },
        });
      }
    });

    // Horizontal scroll animations for sections with horizontal content
    sectionsRef.current.forEach((section) => {
      const horizontalTracks = section.querySelectorAll("[data-horizontal]");
      horizontalTracks.forEach((track) => {
        gsap.to(track, {
          x: () => -(track.scrollWidth - track.parentElement?.scrollWidth || 0),
          scrollTrigger: {
            trigger: section,
            start: "top center",
            end: "bottom center",
            scrub: 1,
            pin: false,
            markers: false,
          },
        });
      });
    });

    // Scale down effect for background elements as they come into view
    sectionsRef.current.forEach((section) => {
      const bgElements = section.querySelectorAll("[data-scale-down]");
      bgElements.forEach((el) => {
        gsap.fromTo(el, 
          { scale: 1.1, opacity: 0.8 },
          {
            scale: 1,
            opacity: 1,
            scrollTrigger: {
              trigger: section,
              start: "top 80%",
              end: "bottom 20%",
              scrub: 1.5,
              once: true,
            },
          }
        );
      });
    });

    // Cleanup on unmount
    return () => {
      ScrollTrigger.getAll().forEach(trigger => {
        trigger.kill();
      });
    };
  }, []);

  return {};
}
