"use client";

import { useEffect, useRef } from "react";

// Глобальная функция для плавного скролла через Lenis
if (typeof window !== "undefined") {
  (window as any).lenisSmoothScrollTo = function (element: string | number, options?: any) {
    if (!(window as any).__lenisInstance) return;
    
    let target: number | Element | null = null;
    
    if (typeof element === "number") {
      target = element;
    } else {
      const el = document.querySelector(element);
      if (el) target = el;
    }
    
    if (target) {
      (window as any).__lenisInstance.scrollTo(target, {
        offset: 0,
        duration: 1.5,
        easing: (t: number) => (t === 0 || t === 1) ? t : 1 - Math.pow(1 - t, 0.25),
        complete: () => {},
        ...options,
      });
    }
  };
}

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Импортируем Lenis динамически
    import("lenis").then((LenisModule) => {
      const Lenis = LenisModule.Lenis || LenisModule.default || LenisModule;
      
      console.log("✅ Lenis module loaded:", Lenis);
      
      const instance = new Lenis({
        duration: 1.4,
        easing: (t: number) => (t === 0 || t === 1) ? t : 1 - Math.pow(1 - t, 0.25),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 0.75,
        smoothTouch: false,
        touchMultiplier: 1,
        infinite: false,
        lerp: 0.08,
      });

      // Сохраняем экземпляр в window для доступа из других функций
      (window as any).__lenisInstance = instance;
      
      console.log("✅ Lenis instance created:", instance);

      const raf = () => {
        instance.raf();
        requestAnimationFrame(raf);
      };

      raf();
      lenisRef.current = instance;
    }).catch((error) => {
      console.error("❌ Failed to initialize Lenis:", error);
    });

    return () => {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        (window as any).__lenisInstance = null;
      }
    };
  }, []);

  return <>{children}</>;
}
