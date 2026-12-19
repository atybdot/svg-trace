"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import {
  CODE_LANGUAGES,
  formatCode,
  tokenizeCode,
  type CodeLanguage,
  type CodeTokenType,
} from "@/lib/code-formats";

import { IconSwap } from "./controls";

const TOKEN_CLASS: Record<CodeTokenType, string> = {
  comment: "code-comment",
  string: "code-string",
  tag: "code-tag",
  attr: "code-attr",
  keyword: "code-keyword",
  number: "code-number",
  punct: "code-punct",
  text: "code-text",
};

const FILE_NAMES: Record<CodeLanguage, string> = {
  svg: "vector.svg",
  react: "Vector.jsx",
  vue: "Vector.vue",
  svelte: "Vector.svelte",
};

interface CodeDialogProps {
  open: boolean;
  onClose: () => void;
  svg: string;
}

export function CodeDialog({ open, onClose, svg }: CodeDialogProps) {
  const [language, setLanguage] = useState<CodeLanguage>("svg");
  const [copied, setCopied] = useState(false);

  const code = useMemo(() => formatCode(svg, language), [svg, language]);
  const tokens = useMemo(() => tokenizeCode(code), [code]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Copied ${FILE_NAMES[language]}`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard is blocked.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Code"
      wide
      actions={
        <>
          <div role="group" aria-label="Code language" className="flex items-center gap-1">
            {CODE_LANGUAGES.map((item) => (
              <Button
                key={item.id}
                size="xs"
                variant={language === item.id ? "default" : "ghost"}
                aria-pressed={language === item.id}
                onClick={() => {
                  setLanguage(item.id);
                  setCopied(false);
                }}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="xs" onClick={copy} disabled={!svg}>
            <IconSwap
              swapped={copied}
              first={<CopyIcon className="size-3.5" />}
              second={<CheckIcon className="size-3.5" />}
            />
            {copied ? "Copied" : "Copy code"}
          </Button>
        </>
      }
    >
      <pre className="code-block scroll-thin">
        <code>
          {tokens.map((token, index) => (
            <span key={index} className={TOKEN_CLASS[token.type]}>
              {token.value}
            </span>
          ))}
        </code>
      </pre>
    </Modal>
  );
}
