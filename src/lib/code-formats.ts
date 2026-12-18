export type CodeLanguage = "svg" | "react" | "vue" | "svelte";

export const CODE_LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "svg", label: "SVG" },
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
];

const JSX_ATTRS: Record<string, string> = {
  "clip-rule": "clipRule",
  "fill-rule": "fillRule",
  "stroke-width": "strokeWidth",
  "stroke-linecap": "strokeLinecap",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray",
  "stroke-miterlimit": "strokeMiterlimit",
  "fill-opacity": "fillOpacity",
  "stroke-opacity": "strokeOpacity",
  class: "className",
};

function splitSvg(svg: string) {
  const match = svg.match(/<svg([^>]*)>([\s\S]*)<\/svg>/i);
  if (!match) {
    return { attrs: "", inner: svg };
  }
  return { attrs: match[1].trim(), inner: match[2].trim() };
}

function toJsx(markup: string) {
  return markup
    .replace(/\s([a-zA-Z:-]+)=/g, (whole, attr: string) =>
      JSX_ATTRS[attr] ? ` ${JSX_ATTRS[attr]}=` : whole,
    )
    .replace(/<!--([\s\S]*?)-->/g, "{/*$1*/}");
}

function indent(text: string, spaces: number) {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line.trim() ? pad + line.trim() : line))
    .join("\n");
}

export function formatCode(svg: string, language: CodeLanguage): string {
  if (language === "svg") {
    return svg;
  }

  const { attrs, inner } = splitSvg(svg);

  if (language === "react") {
    return [
      "export default function Vector(props) {",
      "  return (",
      `    <svg ${toJsx(attrs)} {...props}>`,
      indent(toJsx(inner), 6),
      "    </svg>",
      "  );",
      "}",
      "",
    ].join("\n");
  }

  if (language === "vue") {
    return ["<template>", `  <svg ${attrs}>`, indent(inner, 4), "  </svg>", "</template>", ""].join(
      "\n",
    );
  }

  return [
    "<script>",
    "  let { ...props } = $props();",
    "</script>",
    "",
    `<svg ${attrs} {...props}>`,
    indent(inner, 2),
    "</svg>",
    "",
  ].join("\n");
}

export type CodeTokenType =
  | "comment"
  | "string"
  | "tag"
  | "attr"
  | "keyword"
  | "number"
  | "punct"
  | "text";

export interface CodeToken {
  type: CodeTokenType;
  value: string;
}

const TOKEN_PATTERN =
  /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w:.-]*|\/?>)|([A-Za-z_:@][\w:.-]*(?=\s*=))|(\b(?:export|default|function|return|const|let|from|import|class|lang)\b)|(\b\d+(?:\.\d+)?\b)|([{}()[\];,])/g;

export function tokenizeCode(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let cursor = 0;

  for (const match of code.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      tokens.push({ type: "text", value: code.slice(cursor, index) });
    }
    const [value] = match;
    let type: CodeTokenType = "punct";
    if (match[1]) type = "comment";
    else if (match[2]) type = "string";
    else if (match[3]) type = "tag";
    else if (match[4]) type = "attr";
    else if (match[5]) type = "keyword";
    else if (match[6]) type = "number";
    tokens.push({ type, value });
    cursor = index + value.length;
  }

  if (cursor < code.length) {
    tokens.push({ type: "text", value: code.slice(cursor) });
  }

  return tokens;
}
