import { EFFECT_KEYS, type Banner, type Effect } from "@/lib/images";
import { COMMON, LOOKS, PREPARE } from "./looks";

const VERTEX = `
attribute vec2 a;
varying vec2 p;
void main() { p = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }`;

/** Longest side of the flattened copy that the drawn looks start from. */
const FLAT_SIDE = 1100;

/**
 * A separate address: a copy cached by a plain <img> elsewhere lacks the
 * storage's permission to read pixels, and WebGL would refuse it.
 */
export const pictureSrc = (url: string) =>
  /^https?:/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}banner` : url;

/** Resolves a theme variable, in any CSS color format, to 0-1 RGB. */
function themeColor(parent: HTMLElement, name: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  parent.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  const ctx = Object.assign(document.createElement("canvas"), {
    width: 1,
    height: 1,
  }).getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255] as const;
}

export interface Painter {
  /** Draws one frame. Returns false when this look can't be drawn here. */
  paint: (
    banner: Banner,
    time: number,
    mouse?: { x: number; y: number },
  ) => boolean;
  dispose: () => void;
}

/** Prepares a picture for drawing in any look, in the theme colors found at `scope`. Returns null when WebGL can't be used. */
export function createPainter(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  scope: HTMLElement,
): Painter | null {
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;

  const build = (body: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, COMMON + body],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const at = (name: string) => gl.getUniformLocation(program, name);
    return {
      program,
      tex: at("tex"),
      toonTex: at("toonTex"),
      res: at("res"),
      img: at("img"),
      mouse: at("mouse"),
      crop: at("crop"),
      main1: at("main1"),
      main2: at("main2"),
      t: at("t"),
    };
  };

  const createTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    return texture;
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const picture = createTexture();
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  } catch {
    return null; // the picture's host doesn't let pages read its pixels
  }
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const main1 = themeColor(scope, "--primary");
  const main2 = themeColor(scope, "--secondary");

  /** Flattens the picture once, so drawn looks stay cheap on every frame. */
  const flatten = () => {
    const scale = Math.min(1, FLAT_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    let from = picture;
    gl.activeTexture(gl.TEXTURE0);
    for (const pass of PREPARE) {
      const step = build(pass);
      if (!step) return null;
      const to = createTexture();
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      const target = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        to,
        0,
      );
      gl.useProgram(step.program);
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, from);
      gl.uniform2f(step.img, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(target);
      gl.deleteProgram(step.program);
      if (from !== picture) gl.deleteTexture(from);
      from = to;
    }
    return from;
  };

  let flat: WebGLTexture | null = null;
  const looks = new Map<Effect, ReturnType<typeof build>>();
  return {
    paint({ effect, crop }, time, mouse = { x: 0, y: 0 }) {
      if (!looks.has(effect)) {
        if (LOOKS[effect].includes("toon(")) flat ??= flatten();
        looks.set(
          effect,
          build(
            `${LOOKS[effect]}\nvoid main() { gl_FragColor = vec4(look(), 1.); }`,
          ),
        );
      }
      const look = looks.get(effect);
      if (!look) return false;
      gl.useProgram(look.program);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, flat ?? picture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.uniform1i(look.tex, 0);
      gl.uniform1i(look.toonTex, 1);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(look.res, canvas.width, canvas.height);
      gl.uniform2f(look.img, width, height);
      gl.uniform2f(look.mouse, mouse.x, mouse.y);
      gl.uniform3f(look.crop, crop.zoom, crop.x / 100, crop.y / 100);
      gl.uniform3f(look.main1, ...main1);
      gl.uniform3f(look.main2, ...main2);
      gl.uniform1f(look.t, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      for (const look of looks.values())
        if (look) gl.deleteProgram(look.program);
      gl.deleteTexture(picture);
      gl.deleteTexture(flat);
    },
  };
}

/**
 * Draws a small still of the picture in every look, one per frame so the page
 * stays responsive. Stops when `signal` aborts.
 */
export async function drawThumbnails(
  banner: Banner,
  scope: HTMLElement,
  signal: AbortSignal,
  onReady: (effect: Effect, src: string) => void,
) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = pictureSrc(banner.url);
  await image.decode();
  if (signal.aborted) return;
  const canvas = Object.assign(document.createElement("canvas"), {
    width: 320,
    height: 320,
  });
  const painter = createPainter(canvas, image, scope);
  if (!painter) return;
  for (const effect of EFFECT_KEYS) {
    await new Promise(requestAnimationFrame);
    if (signal.aborted) break;
    if (painter.paint({ ...banner, effect }, 2.5))
      onReady(effect, canvas.toDataURL("image/jpeg", 0.8));
  }
  painter.dispose();
  // Browsers allow few of these at once; hand it back now.
  canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
}
