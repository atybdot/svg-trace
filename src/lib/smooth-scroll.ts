import Lenis from "lenis";

let lenis: Lenis | null = null;
let initialized = false;

export function initSmoothScroll(): void {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  initialized = true;

  const instance = new Lenis({
    autoRaf: true,
    anchors: true,
    stopInertiaOnNavigate: true,
    lerp: 0.1,
  });
  lenis = instance;

  const sync = () => {
    instance.resize();
  };

  document.addEventListener("astro:after-swap", sync);
  window.addEventListener("pageshow", sync);
}

export function getLenis(): Lenis | null {
  return lenis;
}
