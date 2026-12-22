"use client";

import { cn } from "cn";
import { useEffect, useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  size?: "default" | "wide" | "settings";
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  meta,
  actions,
  footer,
  children,
  size = "default",
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const getFocusable = () =>
      panel
        ? [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
            (element) =>
              element.getClientRects().length > 0 &&
              !element.matches(":disabled") &&
              element.getAttribute("aria-disabled") !== "true",
          )
        : [];
    (getFocusable()[0] ?? panel)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) {
        return;
      }
      const nodes = getFocusable();
      if (nodes.length === 0) {
        return;
      }
      const index = nodes.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          nodes[nodes.length - 1].focus();
        }
      } else if (index === -1 || index === nodes.length - 1) {
        event.preventDefault();
        nodes[0].focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      root.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [open]);

  return (
    <div
      className="modal-layer"
      data-lenis-prevent
      data-open={open}
      inert={!open}
      aria-hidden={!open}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className={cn(
          "surface modal-panel",
          size === "wide" && "modal-panel-wide",
          size === "settings" && "modal-panel-settings",
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className="modal-head">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="modal-title">{title}</h2>
            {meta}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onClose}
              aria-label={`Close ${title}`}
              title="Close"
            >
              <CloseIcon />
            </Button>
          </div>
        </header>
        <div className="modal-body scroll-thin">{children}</div>
        {footer ? <footer className="modal-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}
