import { useCallback, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  RotateCcwIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { IconSwap } from "@/components/workbench/controls";

interface StudioHeaderProps {
  hasImage: boolean;
  hasResult: boolean;
  preparing: boolean;
  running: boolean;
  copied: boolean;
  onOpen: () => void;
  onCopy: () => void;
  onStartOver: () => void;
  onDownload: () => void;
}

const base = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const themeRun = useRef(0);
  const [dark, setDark] = useState(() =>
    typeof document === "undefined" ? false : document.documentElement.classList.contains("dark"),
  );

  const apply = useCallback((next: boolean, persist: boolean) => {
    const root = document.documentElement;
    root.classList.toggle("dark", next);
    root.style.colorScheme = next ? "dark" : "light";
    setDark(next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", next ? "#160d12" : "#fff3e8");
    }
    if (persist) {
      try {
        localStorage.setItem("theme", next ? "dark" : "light");
      } catch {
        // Private mode can refuse storage. The class still applies.
      }
    }
  }, []);

  const toggle = useCallback(() => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const run = (themeRun.current += 1);
    const cleanup = () => {
      if (themeRun.current === run) {
        root.classList.remove("theme-switching");
      }
    };
    root.classList.add("theme-switching");

    if (reduceMotion || typeof document.startViewTransition !== "function") {
      apply(next, true);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(cleanup);
      });
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 32;
    const y = rect ? rect.top + rect.height / 2 : 32;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${Math.ceil(radius)}px`);

    const transition = document.startViewTransition(() => {
      apply(next, true);
    });
    transition.finished.then(cleanup, cleanup);
  }, [apply]);

  const label = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Button
      ref={buttonRef}
      variant="ghost"
      size="icon"
      className="relative"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <ThemeSunIcon aria-hidden="true" />
      <ThemeMoonIcon aria-hidden="true" />
    </Button>
  );
}

export function StudioHeader({
  hasImage,
  hasResult,
  preparing,
  running,
  copied,
  onOpen,
  onCopy,
  onStartOver,
  onDownload,
}: StudioHeaderProps) {
  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <a
          href={base}
          className="flex min-w-0 items-center gap-2.5 rounded-ctl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-5 shrink-0 text-foreground">
            <path
              d="M9 21.5c0-6.5 4-10.5 14-10.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <circle cx="9" cy="21.5" r="2.6" fill="currentColor" />
            <circle cx="23" cy="11" r="2.6" fill="currentColor" />
          </svg>
          <span className="truncate text-xl leading-none font-bold tracking-tight">svg-trace</span>
        </a>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1.5 md:flex">
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpen}
              aria-label="Open image"
              title="Open image"
              disabled={preparing || running}
            >
              <UploadIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onStartOver}
              aria-label="Start over"
              title="Start over"
              disabled={!hasImage}
            >
              <RotateCcwIcon />
            </Button>
            <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-border" />
            <Button
              variant="outline"
              size="sm"
              onClick={onCopy}
              aria-label={copied ? "SVG code copied" : "Copy SVG code"}
              title={copied ? "SVG code copied" : "Copy SVG code"}
              disabled={!hasResult}
            >
              <IconSwap swapped={copied} first={<CopyIcon />} second={<CheckIcon />} />
              <span>Copy</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onDownload}
              disabled={!hasResult}
              aria-label="Download SVG"
              title="Download SVG"
            >
              <DownloadIcon />
              <span>Download</span>
            </Button>
          </div>
          <div className="flex items-center gap-1.5 md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpen}
              aria-label="Open image"
              title="Open image"
              disabled={preparing || running}
            >
              <UploadIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onCopy}
              aria-label={copied ? "SVG code copied" : "Copy SVG code"}
              title={copied ? "SVG code copied" : "Copy SVG code"}
              disabled={!hasResult}
            >
              <IconSwap swapped={copied} first={<CopyIcon />} second={<CheckIcon />} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onDownload}
              disabled={!hasResult}
              aria-label="Download SVG"
              title="Download SVG"
            >
              <DownloadIcon />
            </Button>
          </div>
          <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-border" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
