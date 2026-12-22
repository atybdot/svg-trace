import { useEffect, useRef, type CSSProperties, type RefObject } from "react";

const VERTEX_SHADER = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x + 1.0, 1.0 - p.y) * 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D img;
uniform vec2 texel;
uniform float time;
uniform float bandOn;
varying vec2 uv;

float value(vec2 offset) {
  vec4 color = texture2D(img, uv + offset * texel);
  return dot(color.rgb, vec3(0.299, 0.587, 0.114)) * color.a + color.a;
}

void main() {
  float gx = value(vec2(1.0, 0.0)) - value(vec2(-1.0, 0.0));
  float gy = value(vec2(0.0, 1.0)) - value(vec2(0.0, -1.0));
  float edge = smoothstep(0.08, 0.5, length(vec2(gx, gy)));

  float p = fract((uv.x + uv.y) * 0.5 - time / 1.4);
  float band = smoothstep(0.0, 0.35, p) * (1.0 - smoothstep(0.35, 0.5, p));

  float alpha = edge * mix(0.6, 0.2 + 0.8 * band, bandOn);
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.92) * alpha, alpha);
}`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface EdgeHighlightProps {
  src: string;
  active: boolean;
  reducedMotion: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  style?: CSSProperties;
}

/**
 * Pending-state effect: a fullscreen WebGL pass that outlines the source
 * image's edges and sweeps a soft diagonal highlight along them.
 */
export function EdgeHighlight({
  src,
  active,
  reducedMotion,
  canvasRef,
  style,
}: EdgeHighlightProps) {
  const activeRef = useRef(active);
  const reducedRef = useRef(reducedMotion);
  const controlsRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    activeRef.current = active;
    reducedRef.current = reducedMotion;
    if (active) {
      controlsRef.current?.start();
    } else {
      controlsRef.current?.stop();
    }
  }, [active, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      return;
    }

    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertex || !fragment) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buffer = gl.createBuffer();
    const texture = gl.createTexture();
    if (!buffer || !texture) {
      if (buffer) gl.deleteBuffer(buffer);
      if (texture) gl.deleteTexture(texture);
      gl.deleteProgram(program);
      return;
    }

    const selectProgram = gl.useProgram.bind(gl);
    selectProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const uImg = gl.getUniformLocation(program, "img");
    const uTexel = gl.getUniformLocation(program, "texel");
    const uTime = gl.getUniformLocation(program, "time");
    const uBand = gl.getUniformLocation(program, "bandOn");

    let disposed = false;
    let ready = false;
    let raf = 0;
    let startedAt = 0;

    const draw = (now: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) {
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bufferWidth = Math.max(1, Math.round(width * dpr));
      const bufferHeight = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
        canvas.width = bufferWidth;
        canvas.height = bufferHeight;
      }

      gl.viewport(0, 0, bufferWidth, bufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      selectProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uImg, 0);
      gl.uniform2f(uTexel, 1.5 / width, 1.5 / height);
      gl.uniform1f(uTime, reducedRef.current ? 0 : (now - startedAt) / 1000);
      gl.uniform1f(uBand, reducedRef.current ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      raf = 0;
      if (disposed || !activeRef.current) {
        return;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const start = () => {
      if (disposed || !ready || !activeRef.current || raf) {
        return;
      }
      startedAt = performance.now();
      raf = requestAnimationFrame(loop);
    };

    controlsRef.current = { start, stop };

    const image = new Image();
    image.decoding = "async";
    let uploaded = false;

    const upload = () => {
      if (disposed || uploaded) {
        return;
      }
      uploaded = true;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      ready = true;
      start();
    };

    image.addEventListener("load", upload, { once: true });
    image.src = src;
    if (image.complete && image.naturalWidth > 0) {
      upload();
    }

    return () => {
      disposed = true;
      stop();
      controlsRef.current = null;
      image.removeEventListener("load", upload);
      image.removeAttribute("src");
      if (!gl.isContextLost()) {
        gl.deleteTexture(texture);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [src, canvasRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className="trace-edge-canvas" style={style} />;
}
