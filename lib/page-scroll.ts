export function getPageScroller(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.getElementById("page-content");
}

export function scrollPageToId(hash: string, behavior: ScrollBehavior = "smooth") {
  const id = hash.replace(/^#/, "");
  if (!id) return;
  const el = document.getElementById(id);
  const scroller = getPageScroller();
  if (!el) return;

  // Если Lenis доступен, используем его плавный скролл
  if ((window as any).lenisSmoothScrollTo) {
    (window as any).lenisSmoothScrollTo(`#${id}`, {
      offset: 0,
      duration: 1.5,
    });
    return;
  }

  if (!scroller) {
    el.scrollIntoView({ behavior, block: "start" });
    return;
  }

  const nextTop =
    el.getBoundingClientRect().top -
    scroller.getBoundingClientRect().top +
    scroller.scrollTop;
  scroller.scrollTo({ top: Math.max(0, nextTop), behavior });
}
