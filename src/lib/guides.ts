export interface GuideSetting {
  label: string;
  value: string;
  note: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  heading: string;
  lede: string;
  intro: string[];
  preset: {
    label: string;
    hint: string;
    detail: string;
  };
  steps: string[];
  settings: GuideSetting[];
  tips: string[];
  faq: GuideFaq[];
  related: string[];
}

export const GUIDES: Guide[] = [
  {
    slug: "logo-to-svg",
    title: "Logo to SVG Converter in Your Browser | svg-trace",
    description:
      "Turn a PNG or JPEG logo into clean editable SVG paths with the Clipart preset. Free browser tracing with no upload and no account.",
    heading: "Convert a logo to SVG in your browser",
    lede: "Turn a flat logo, icon, or wordmark into editable SVG paths.",
    intro: [
      "The Clipart preset groups similar pixels, fits vector paths to the edges, and keeps the palette small. Copy the SVG or export it as React, Vue, or Svelte.",
    ],
    preset: {
      label: "Clipart",
      hint: "Flat shapes, clean edges, small palette.",
      detail: "Clipart model, overlap layering, 18% tolerance, 5 px² minimum area.",
    },
    steps: [
      "Start with a PNG or WebP at least 512 px wide.",
      "Drop the logo into the studio.",
      "Choose Clipart and set a color cap of 8 to 16.",
      "Turn on Remove background for solid backdrops, then copy the SVG.",
    ],
    settings: [
      { label: "Preset", value: "Clipart", note: "Sets flat-shape tracing." },
      {
        label: "Color cap",
        value: "8 to 16",
        note: "Stops gradients becoming extra fills.",
      },
      {
        label: "Color tolerance",
        value: "18%",
        note: "Merges similar shades. Lower it if brand colors blend.",
      },
      {
        label: "Minimum area",
        value: "5 px²",
        note: "Drops JPEG specks and edge noise.",
      },
      {
        label: "Remove background",
        value: "Optional",
        note: "Clears a plain backdrop.",
      },
    ],
    tips: [
      "PNG or WebP beats JPEG around sharp edges.",
      "One-color wordmarks trace cleanly with a color cap of 2 or 4.",
      "Check the SVG on a light background before shipping.",
    ],
    faq: [
      {
        question: "Why does my logo have extra colors?",
        answer:
          "Anti-aliasing and JPEG noise create in-between shades. Lower the color cap, raise Minimum area, or start from a PNG.",
      },
      {
        question: "Can I remove a white background?",
        answer: "Yes. Turn on Remove background in Settings before you copy the SVG.",
      },
      {
        question: "Does svg-trace upload my logo?",
        answer:
          "No. The file is traced in your browser with WebAssembly and never leaves your device.",
      },
    ],
    related: ["line-art-to-svg", "photo-to-svg"],
  },
  {
    slug: "photo-to-svg",
    title: "Photo to SVG Converter in Your Browser | svg-trace",
    description:
      "Turn a photo into a stylized SVG with the Photo or Gradient preset. Browser-only tracing with no upload and no account needed.",
    heading: "Convert a photo to SVG",
    lede: "Turn a photo into layered vector shapes. Use Photo for color blocks or Gradient for smooth shading.",
    intro: [
      "Tracing groups colors into shapes, so photos come out like posters or illustrations. Photo keeps more detail. Gradient keeps skies, skin, and shadows smooth.",
    ],
    preset: {
      label: "Photo or Gradient",
      hint: "Photo gives poster blocks. Gradient keeps shading.",
      detail: "Photo: 8% tolerance, 4 px² minimum. Gradient: 22% tolerance with gradients on.",
    },
    steps: [
      "Choose the smallest photo that still has the detail you need.",
      "Load it and pick Photo or Gradient.",
      "Set a color cap of 24 to 32 for detail, or 8 to 12 for a poster look.",
      "Lower the color cap, raise Minimum area, or set Max size to shrink the file.",
    ],
    settings: [
      {
        label: "Preset",
        value: "Photo or Gradient",
        note: "Photo gives crisp bands. Gradient keeps smooth transitions.",
      },
      {
        label: "Color cap",
        value: "24 to 32",
        note: "More colors add detail and file size.",
      },
      {
        label: "Color tolerance",
        value: "8% to 22%",
        note: "Higher values merge similar tones.",
      },
      { label: "Minimum area", value: "4 px²", note: "Drops tiny speckles." },
      {
        label: "Max size",
        value: "Optional KB",
        note: "Caps SVG weight for the web.",
      },
    ],
    tips: [
      "Crop to the subject before tracing.",
      "High-contrast photos trace cleaner than low-light ones.",
      "Check the result at its final display size.",
    ],
    faq: [
      {
        question: "Why does my photo look like a poster?",
        answer:
          "Tracing reduces continuous tone to a limited palette of shapes. Raise the color cap or use Gradient for smoother shading.",
      },
      {
        question: "Why is the SVG from a photo so large?",
        answer:
          "Detailed photos produce many paths. Lower the color cap, raise Minimum area, or set Max size in KB.",
      },
      {
        question: "Does tracing a photo upload it anywhere?",
        answer: "No. Decoding, scaling, and tracing all run in your browser.",
      },
    ],
    related: ["logo-to-svg", "line-art-to-svg"],
  },
  {
    slug: "line-art-to-svg",
    title: "Line Art to SVG Converter for Sketches | svg-trace",
    description:
      "Trace sketches, ink drawings, and coloring pages into editable SVG shapes in your browser. Free, private, and no upload required.",
    heading: "Convert line art and sketches to SVG",
    lede: "Turn ink drawings, pencil sketches, and coloring pages into editable SVG strokes.",
    intro: [
      "Line art is already close to vector. The Line preset follows ink edges. Centerline turns pen strokes into single-stroke paths for plotting or editing.",
    ],
    preset: {
      label: "Line",
      hint: "Sketches and ink traced as shapes.",
      detail: "Drawing model, overlap layering, 20% tolerance, smart de-antialiasing.",
    },
    steps: [
      "Scan or photograph the drawing on plain white paper.",
      "Load it and choose the Line preset.",
      "Set the color cap to 2 or 4 and turn on Remove background.",
      "Switch Algorithm to Centerline for pen plots, then copy the SVG.",
    ],
    settings: [
      { label: "Preset", value: "Line", note: "Tuned for strokes and sketches." },
      {
        label: "Algorithm",
        value: "Overlap or Centerline",
        note: "Overlap keeps thickness. Centerline follows the middle of each stroke.",
      },
      {
        label: "Color cap",
        value: "2 to 4",
        note: "Keeps monochrome ink clean.",
      },
      {
        label: "Color tolerance",
        value: "20%",
        note: "Lower it to keep faint pencil lines.",
      },
      {
        label: "Minimum area",
        value: "5 px²",
        note: "Removes paper specks and dust.",
      },
    ],
    tips: [
      "Crop the scan to the drawing.",
      "Raise contrast if the paper is gray.",
      "Turn off Emit circle elements for irregular blobs.",
    ],
    faq: [
      {
        question: "Should I use Overlap or Centerline?",
        answer:
          "Overlap preserves stroke thickness. Centerline follows the middle of each line and suits pen plots and single-stroke paths.",
      },
      {
        question: "Why do faint pencil lines disappear?",
        answer:
          "The tracer groups light pixels into the background. Lower Color tolerance or raise contrast in the source.",
      },
      {
        question: "Can I trace a coloring page?",
        answer:
          "Yes. Use Line with a color cap of 2 to 4. Each enclosed area becomes a separate path you can recolor.",
      },
    ],
    related: ["logo-to-svg", "photo-to-svg"],
  },
];

export function findGuide(slug: string): Guide {
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) {
    throw new Error(`Unknown guide: ${slug}`);
  }
  return guide;
}

export function guidePath(slug: string): string {
  return `/guides/${slug}/`;
}
