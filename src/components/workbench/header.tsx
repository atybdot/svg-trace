import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
  UploadIcon,
} from "@/components/ui/icons";
import { CODE_LANGUAGES, type CodeLanguage } from "@/lib/code-formats";
import { applyTheme, currentTheme, THEME_EVENT, type Theme } from "@/lib/theme";

import { IconSwap } from "./controls";

const DropdownMenu = lazy(() =>
  import("@/components/ui/menu").then((module) => ({ default: module.DropdownMenu })),
);

interface StudioHeaderProps {
  hasImage: boolean;
  hasResult: boolean;
  copied: boolean;
  language: CodeLanguage;
  onCopyFormat: (language: CodeLanguage) => void;
  onNewImage: () => void;
  onDownload: () => void;
}

const base = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const LANGUAGE_ITEMS = CODE_LANGUAGES.map((language) => ({
  value: language.id,
  label: language.label,
}));

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = (event?: Event) => {
      setDark(event ? (event as CustomEvent<string>).detail === "dark" : currentTheme() === "dark");
    };
    const frame = window.requestAnimationFrame(() => sync());
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  const apply = useCallback((next: boolean, persist: boolean) => {
    applyTheme(next ? "dark" : "light", { persist });
    setDark(next);
  }, []);

  const pendingTheme = useRef<Theme | null>(null);

  const toggle = useCallback(() => {
    const current = pendingTheme.current ?? currentTheme();
    const theme: Theme = current === "dark" ? "light" : "dark";
    pendingTheme.current = theme;

    const commit = () => {
      if (pendingTheme.current === theme) {
        pendingTheme.current = null;
      }
      apply(theme === "dark", true);
    };
    void import("@/lib/glimm").then(({ sweepTheme }) => sweepTheme(theme, commit)).catch(commit);
  }, [apply]);

  const label = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Button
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
  copied,
  language,
  onCopyFormat,
  onNewImage,
  onDownload,
}: StudioHeaderProps) {
  const languageLabel = CODE_LANGUAGES.find((item) => item.id === language)?.label ?? "SVG";
  const copyLabel = `Copy code as ${languageLabel}`;
  const copyTrigger = (
    <>
      <IconSwap swapped={copied} first={<CopyIcon />} second={<CheckIcon />} />
      <span className="hidden sm:inline">Copy {languageLabel}</span>
      <span className="flex">
        <ChevronDownIcon className="size-4" />
      </span>
    </>
  );

  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <a
          href={base}
          className="flex shrink-0 items-center gap-2 rounded-ctl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-2.5"
        >
          <img
            src={`${base}favicon.svg?v=4`}
            alt=""
            width={28}
            height={28}
            className="size-7 shrink-0"
          />
          <span className="studio-wordmark text-base leading-tight font-bold tracking-tight whitespace-nowrap sm:text-lg">
            svg-trace
          </span>
        </a>

        <div className="studio-header-actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={onNewImage}
            aria-label="New image"
            title="New image"
            disabled={!hasImage}
          >
            <UploadIcon />
            <span className="hidden sm:inline">New image</span>
          </Button>

          {hasResult ? (
            <Suspense
              fallback={
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-16 justify-center sm:w-40"
                  aria-label={copyLabel}
                  disabled
                >
                  {copyTrigger}
                </Button>
              }
            >
              <DropdownMenu
                wide
                ariaLabel={copyLabel}
                trigger={copyTrigger}
                value={language}
                items={LANGUAGE_ITEMS}
                onChange={(next) => onCopyFormat(next as CodeLanguage)}
              />
            </Suspense>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-16 justify-center sm:w-40"
              aria-label={copyLabel}
              disabled
            >
              {copyTrigger}
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onDownload}
            disabled={!hasResult}
            aria-label="Download SVG"
            title="Download SVG"
          >
            <DownloadIcon />
            <span className="hidden sm:inline">Download</span>
          </Button>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
