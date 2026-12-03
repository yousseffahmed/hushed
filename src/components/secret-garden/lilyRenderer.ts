import {
  BufferAttribute, BufferGeometry, Group, LineSegments, OrthographicCamera,
  Points, Scene, ShaderMaterial, Vector2, WebGLRenderer
} from "three";
import { buildBouquet } from "./bouquet";

function framing(width: number, height: number) {
  const landscape = width / height > 1.35;
  const scale = Math.min(width / 4.05, height / (landscape ? 7.05 : 6.9));
  return { scale, center: height * (landscape ? 0.415 : 0.43) };
}

const vertexShader = `
  uniform float time, reveal, pixelRatio, grainSize, dust, rippleAge;
  uniform vec2 ripplePosition, viewport;
  varying vec3 grainColor;
  varying float grain, visibility;
  void main() {
    grain = fract(sin(dot(position, vec3(23.21, 83.13, 53.35))) * 7313.91);
    vec3 p = position;
    if (dust > 0.5) {
      p.xy += vec2(sin(time * .18 + p.z * 5.), cos(time * .24 + p.x * 3.)) * .17;
    } else {
      p.x += sin(time * .82 + p.y * 1.5) * (.017 + .009 * (p.y + 2.55));
      p.y += cos(time * .62 + p.x * 2.2) * .017;
      p.z += sin(time * 1.2 + p.y * 2.8 + p.x) * .023;
      p += (1. - reveal) * vec3(sin(p.y * 5. + p.z), cos(p.x * 8.), sin(p.x * 7.)) * .62;
    }
    vec4 screen = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    float distanceToTap = length(((screen.xy / screen.w * .5 + .5) - ripplePosition) * viewport / viewport.y);
    float ripple = exp(-abs(distanceToTap - rippleAge * .4) * 36.) * max(0., 1. - rippleAge / 1.7);
    gl_Position = screen;
    gl_PointSize = (dust > .5 ? 1.1 + 2.5 * pow(grain, 7.) : grainSize * (.78 + .44 * grain + step(.983, grain) * .58)) * pixelRatio;
    grainColor = color * (.95 + .11 * sin(grain * 51. + time * 1.7) + ripple * .7);
    visibility = dust > .5 ? .17 + .42 * pow(grain, 5.) : reveal;
  }
`;

const fragmentShader = `
  uniform float filament;
  varying vec3 grainColor;
  varying float grain, visibility;
  void main() {
    float alpha = visibility * .29;
    if (filament < .5) {
      float radius = length(gl_PointCoord - vec2(.5));
      if (radius > .5) discard;
      alpha = (1. - smoothstep(.18, .5, radius)) * visibility;
    }
    gl_FragColor = vec4(grainColor, alpha);
    #include <colorspace_fragment>
  }
`;

export function createLilyRenderer(canvas: HTMLCanvasElement) {
  const mobile = matchMedia("(pointer: coarse)").matches || canvas.clientWidth <= 600;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false });
  const data = buildBouquet(mobile ? 1.06 : 1.62);
  const scene = new Scene();
  const bouquet = new Group();
  const camera = new OrthographicCamera(0, 0, 0, 0, 0.1, 40);
  camera.position.z = 9;
  const ripplePosition = new Vector2(-2, -2);
  const viewport = new Vector2();
  const shared = {
    time: { value: 0 }, reveal: { value: 0 }, pixelRatio: { value: 1 }, grainSize: { value: 2 }, rippleAge: { value: 5 },
    ripplePosition: { value: ripplePosition }, viewport: { value: viewport }
  };
  const makeLayer = (position: Float32Array, color: Float32Array, filament = false, dust = false) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("color", new BufferAttribute(color, 3));
    const material = new ShaderMaterial({
      vertexShader, fragmentShader, vertexColors: true, transparent: true,
      depthWrite: !filament && !dust, depthTest: !dust,
      uniforms: { ...shared, filament: { value: Number(filament) }, dust: { value: Number(dust) } }
    });
    return filament ? new LineSegments(geometry, material) : new Points(geometry, material);
  };
  const grains = makeLayer(data.positions, data.colors);
  const fibers = makeLayer(data.fibers, data.fiberColors, true);
  const motes = makeLayer(data.dust, Float32Array.from(data.dust, (_, i) => [0.8, 0.34, 0.46][i % 3]), false, true);
  grains.renderOrder = 1;
  fibers.renderOrder = 2;
  bouquet.add(grains, fibers);
  scene.add(bouquet, motes);
  let quality = Math.min(devicePixelRatio || 1, mobile ? 1.55 : 1.8);

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const { scale, center } = framing(width, height);
    renderer.setPixelRatio(quality);
    renderer.setSize(width, height, false);
    viewport.set(width, height);
    shared.pixelRatio.value = quality;
    shared.grainSize.value = Math.max(1.75, Math.min(2.95, scale * 0.026));
    camera.left = -width / (2 * scale);
    camera.right = width / (2 * scale);
    camera.top = center / scale;
    camera.bottom = (center - height) / scale;
    camera.updateProjectionMatrix();
  }

  return {
    resize,
    ripple(x: number, y: number) { ripplePosition.set(x, 1 - y); },
    lowerQuality() { quality = Math.min(quality, 1); resize(); },
    draw(time: number, reveal: number, x: number, y: number, rippleAge: number, reduced: boolean) {
      shared.time.value = reduced ? 0 : time;
      shared.reveal.value = reveal;
      shared.rippleAge.value = rippleAge;
      bouquet.rotation.set(y * 0.17, x * 0.28 + (reduced ? 0 : Math.sin(time * 0.28) * 0.10), 0);
      renderer.render(scene, camera);
    },
    dispose() {
      for (const layer of [grains, fibers, motes]) { layer.geometry.dispose(); layer.material.dispose(); }
      renderer.dispose();
    }
  };
}

export function createLilyStill(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const { positions, colors, dust, fibers, fiberColors } = buildBouquet(0.92);
  const order = Array.from({ length: positions.length / 3 }, (_, i) => i * 3).sort((a, b) => positions[a + 2] - positions[b + 2]);
  const srgb = (value: number) => Math.round(Math.min(1, value ** 0.46) * 255);
  const paint = (colors: Float32Array, i: number) => `rgb(${srgb(colors[i])},${srgb(colors[i + 1])},${srgb(colors[i + 2])})`;
  return () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { scale, center } = framing(width, height);
    const x = (v: number) => width / 2 + v * scale;
    const y = (v: number) => center - v * scale;
    ctx.fillStyle = "rgba(240, 162, 186, 0.25)";
    for (let i = 0; i < dust.length; i += 3) ctx.fillRect(x(dust[i]), y(dust[i + 1]), 1, 1);
    ctx.globalAlpha = 0.75;
    for (const i of order) {
      ctx.fillStyle = paint(colors, i);
      ctx.fillRect(x(positions[i]), y(positions[i + 1]), 1.65, 1.65);
    }
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = 0.55;
    for (let i = 0; i < fibers.length; i += 6) {
      ctx.strokeStyle = paint(fiberColors, i);
      ctx.beginPath();
      ctx.moveTo(x(fibers[i]), y(fibers[i + 1]));
      ctx.lineTo(x(fibers[i + 3]), y(fibers[i + 4]));
      ctx.stroke();
    }
  };
}
