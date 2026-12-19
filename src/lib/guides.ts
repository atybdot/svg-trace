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
    title: "Logo to SVG Converter in Your Browser | webstorizer",
    description:
      "Turn a PNG or JPEG logo into clean, editable SVG paths with the Clipart preset. Private browser tracing, no upload, free to use.",
    heading: "Convert a logo to SVG in your browser",
    lede: "Logos, icons, and wordmarks with flat colors trace into tidy SVG shapes. webstorizer's Clipart preset groups similar pixels and fits vector paths to the edges, then you can copy the SVG or export it as a React, Vue, or Svelte component.",
    intro: [
      "A raster logo is a grid of pixels, so enlarging it softens edges. Tracing replaces that grid with paths and fills. The result stays sharp at any size and can be edited in a vector editor or in code.",
      "webstorizer runs the tracing engine locally through WebAssembly. Your logo is never uploaded. The Clipart preset is built for flat shapes and small palettes, and the color tolerance and minimum area controls let you drop compression noise before export.",
    ],
    preset: {
      label: "Clipart",
      hint: "Flat shapes, clean edges, a small palette.",
      detail:
        "Clipart uses the clipart model, overlap algorithm, 18% color tolerance, 5 px² minimum area, and smart de-antialiasing.",
    },
    steps: [
      "Start with the largest clean source you have. A 512 px or wider PNG exports more reliable edges than a small JPEG thumbnail.",
      "Drop the file into the studio or paste it from the clipboard. The image is capped at 2400 px on the long edge and traces automatically.",
      "Choose the Clipart preset in the ribbon, then set a color cap that matches the logo. Most flat logos need 8 to 16 colors.",
      "If the logo sits on a solid background, turn on Remove background. Raise the minimum area to clear stray specks from JPEG artifacts.",
      "Switch the preview between Compare, SVG, and Original to check the edges. Copy the SVG, download it, or open Code for React, Vue, and Svelte output.",
    ],
    settings: [
      {
        label: "Preset",
        value: "Clipart",
        note: "Sets the model, algorithm, and edge handling for flat artwork.",
      },
      {
        label: "Color cap",
        value: "8 to 16",
        note: "Limits the palette so gradients do not become dozens of near-identical fills.",
      },
      {
        label: "Color tolerance",
        value: "18%",
        note: "Higher values merge similar shades. Lower it if two brand colors blend together.",
      },
      {
        label: "Minimum area",
        value: "5 px²",
        note: "Ignores tiny shapes. Raise it to remove sparkle around anti-aliased edges.",
      },
      {
        label: "Roundness",
        value: "3 to 5",
        note: "Lower values keep sharp corners. Higher values smooth curves and letterforms.",
      },
      {
        label: "Remove background",
        value: "Optional",
        note: "Turn it on when the mark sits on a plain background you do not want in the SVG.",
      },
    ],
    tips: [
      "Ask for a PNG, WebP, or BMP source when possible. JPEG compression adds ringing around sharp edges, which tracing can turn into extra colors.",
      "For a one-color wordmark, set the color cap to 2 or 4 and turn on Remove background. The result is smaller and cleaner.",
      "Tiny reversed text often needs a larger source image. Tracing cannot recover letter shapes that are not present in the pixels.",
      "If the SVG needs to be a single color on the web, set a custom palette of your brand colors before tracing, then use the Code panel to export a component.",
      "Check the Download SVG output in a browser before shipping. Open paths and holes in letters are easier to spot on a light background.",
    ],
    faq: [
      {
        question: "Why does my logo have extra colors in the SVG?",
        answer:
          "Anti-aliasing and JPEG compression create transitional colors around edges. Lower the color cap to 8 or 16, raise the minimum area, or start from a lossless PNG. You can also suggest a custom palette and trace again.",
      },
      {
        question: "Can I trace a logo on a white background?",
        answer:
          "Yes. Turn on Remove background in Settings if you want a transparent SVG. If the background is part of the mark, leave it off and keep the white fill as a shape.",
      },
      {
        question: "Does webstorizer upload my logo?",
        answer:
          "No. The file is decoded and traced in your browser with a WebAssembly worker. Nothing is sent to a server.",
      },
    ],
    related: ["line-art-to-svg", "photo-to-svg"],
  },
  {
    slug: "photo-to-svg",
    title: "Photo to SVG Converter in Your Browser | webstorizer",
    description:
      "Turn a photo into a stylized SVG with the Photo or Gradient preset. Browser-only image tracing with no upload, free to use.",
    heading: "Convert a photo to SVG",
    lede: "Tracing a photograph produces a stylized vector image made of layered shapes, not a photoreal copy. Use the Photo preset for poster-like color blocks or the Gradient preset when smooth shading needs to survive the conversion.",
    intro: [
      "A photo contains millions of color variations. Vector output stays manageable when the engine groups those variations into a limited set of shapes and colors. That is why a traced photo looks like a poster, stencil, or illustration rather than the original photograph.",
      "webstorizer gives you two routes. Photo keeps smaller shapes and more colors for detailed posterization. Gradient fits smooth color ramps over flat shapes so skies, skin, and soft lighting keep their transitions. Both run on your device, so a private photo never leaves the browser.",
    ],
    preset: {
      label: "Photo or Gradient",
      hint: "Photo keeps continuous tone with smaller shapes. Gradient keeps shading as gradients over flat shapes.",
      detail:
        "Photo uses the photo model, overlap algorithm, 8% tolerance, 4 px² minimum area, and de-antialiasing off. Gradient uses the same model with 22% tolerance and gradient fitting on.",
    },
    steps: [
      "Pick the smallest source that still has the detail you need. The engine caps the long edge at 2400 px, so a huge camera file is scaled before tracing.",
      "Load the photo, then choose Photo for flat color blocks or Gradient for smoother light and shadow.",
      "Set a color cap of 24 to 32 for a detailed poster look, or lower it to 8 or 12 for a screen-print effect.",
      "Open Settings and set a Max size in KB if the SVG must stay light for the web. The engine reduces paths to approach the target.",
      "Compare the result with the original, then adjust color tolerance and minimum area until noise disappears without losing the subject.",
    ],
    settings: [
      {
        label: "Preset",
        value: "Photo or Gradient",
        note: "Photo gives crisp color bands. Gradient keeps smooth transitions.",
      },
      {
        label: "Color cap",
        value: "24 to 32",
        note: "More colors preserve detail but grow the file. Lower it for a stencil look.",
      },
      {
        label: "Color tolerance",
        value: "8% to 22%",
        note: "Higher values merge similar tones into larger shapes.",
      },
      {
        label: "Minimum area",
        value: "4 px²",
        note: "Removes tiny speckles that add bytes without visible detail.",
      },
      {
        label: "Gradients",
        value: "Off or On",
        note: "Turn on with the Gradient preset to keep smooth shading as gradient fills.",
      },
      {
        label: "Max size",
        value: "Optional KB limit",
        note: "Caps SVG weight for web use. Very small limits simplify the image heavily.",
      },
    ],
    tips: [
      "Crop the photo to the subject first. Background detail adds paths and colors that do not help the illustration.",
      "High-contrast scenes with clear shapes trace better than low-light images full of sensor noise.",
      "Portraits often look best with Gradient and a cap of 16 to 24 colors. Architecture and products often suit Photo with 24 to 32.",
      "Use the X-ray overlay in Settings to inspect how shapes overlap before you download the file.",
      "Set a Max size before exporting for the web, then check the SVG in the destination layout at its real display size.",
    ],
    faq: [
      {
        question: "Why does my photo look like a poster after tracing?",
        answer:
          "Vector tracing reduces continuous tone to a limited palette of shapes. Increase the color cap and use Gradient for smoother shading, or accept the poster look as a deliberate style.",
      },
      {
        question: "Why is the SVG from a photo so large?",
        answer:
          "Detailed photos produce many paths. Lower the color cap, raise the minimum area, crop the image, or set a Max size in KB to simplify the output.",
      },
      {
        question: "Does tracing a photo upload it anywhere?",
        answer:
          "No. Decoding, downscaling, and tracing all happen in your browser. The photo stays on your device.",
      },
    ],
    related: ["logo-to-svg", "line-art-to-svg"],
  },
  {
    slug: "line-art-to-svg",
    title: "Line Art to SVG Converter for Sketches and Ink | webstorizer",
    description:
      "Trace sketches, ink drawings, and coloring pages into editable SVG shapes in your browser. Private, free, no upload required.",
    heading: "Convert line art and sketches to SVG",
    lede: "Ink drawings, pencil sketches, and coloring pages have clear dark strokes and open paper. The Line preset traces those strokes into editable paths, and the Centerline algorithm can turn pen work into single-stroke outlines.",
    intro: [
      "Line art is already close to vector. Pixels around a drawn stroke become a filled shape that follows the ink, so the SVG scales cleanly for print, cutting machines, and web graphics.",
      "webstorizer's Line preset uses the drawing model with smart de-antialiasing and 20% color tolerance. If your drawing has a paper background, turn on Remove background. For pen plots and single-stroke drawings, try the Centerline algorithm in Settings to follow the middle of each line.",
    ],
    preset: {
      label: "Line",
      hint: "Sketches and ink traced as shapes along the strokes.",
      detail:
        "Line uses the drawing model, overlap algorithm, 3 px overlap, 20% tolerance, 5 px² minimum area, and smart de-antialiasing.",
    },
    steps: [
      "Use an even, high-contrast source. A scan or a well-lit photo on white paper traces more predictably than a dim photo with shadows.",
      "Load the image and choose the Line preset.",
      "Open Settings and set the color cap to 2 or 4 for monochrome ink. Turn on Remove background if the paper should become transparent.",
      "Raise Minimum area to clear dust, paper texture, and stray marks. Lower Color tolerance if faint strokes disappear.",
      "For single-stroke output, switch Algorithm to Centerline, then compare the result. Trace again and download the SVG.",
    ],
    settings: [
      {
        label: "Preset",
        value: "Line",
        note: "Uses the drawing model tuned for strokes and sketches.",
      },
      {
        label: "Algorithm",
        value: "Overlap or Centerline",
        note: "Overlap keeps filled strokes. Centerline follows the middle of a line for single-stroke output.",
      },
      {
        label: "Color cap",
        value: "2 to 4",
        note: "Small palettes keep monochrome ink clean and the file small.",
      },
      {
        label: "Color tolerance",
        value: "20%",
        note: "Lower it to keep faint pencil lines. Higher values merge soft strokes with the background.",
      },
      {
        label: "Minimum area",
        value: "5 px²",
        note: "Raise it to remove specks from paper texture and scanner dust.",
      },
      {
        label: "Remove background",
        value: "On for paper",
        note: "Drops a plain light background so the SVG has transparent space around the drawing.",
      },
    ],
    tips: [
      "Crop the scan to the drawing before tracing. Wide empty margins add paths for nothing.",
      "If the paper is gray or uneven, adjust contrast in an image editor first. Cleaner input means fewer junk shapes.",
      "Coloring pages usually work well with Line and a low color cap, then you can recolor paths in a vector editor.",
      "Emitting circle primitives can help technical drawings with round holes or dots. Turn it off if the image has irregular blobs.",
      "Use the X-ray overlay to spot overlapping strokes, then raise the minimum area or choose Centerline for a cleaner outline.",
    ],
    faq: [
      {
        question: "Should I use Overlap or Centerline for a pen sketch?",
        answer:
          "Overlap preserves the thickness and shape of the drawn stroke. Centerline follows the middle of each line and works better when you need single-stroke paths for plotting or editing.",
      },
      {
        question: "Why do faint pencil lines disappear?",
        answer:
          "The tracer groups similar light pixels into the background. Lower the color tolerance, raise contrast in the source, or turn off Remove background to keep faint strokes.",
      },
      {
        question: "Can I trace a coloring page into SVG?",
        answer:
          "Yes. Use the Line preset with a color cap of 2 to 4. The enclosed areas become separate vector shapes that you can fill with your own colors after export.",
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
