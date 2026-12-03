import { Color, Quaternion, Vector3 } from "three";

const TAU = Math.PI * 2;
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const forward = point(0, 0, 1);
const ivory = new Color("#ffe3e2");
const pollen = new Color("#f3b45e");
const light = point(-0.6, 0.8, 1).normalize();

export function buildBouquet(density: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const fibers: number[] = [];
  const fiberColors: number[] = [];
  let seed = 934271;
  const random = () => {
    seed = (Math.imul(seed, 747796405) + 2891336453) >>> 0;
    const bits = Math.imul((seed >>> ((seed >>> 28) + 4)) ^ seed, 277803737);
    return ((bits ^ (bits >>> 22)) >>> 0) / 4294967296;
  };
  const add = (p: Vector3, color: Color, shine = 1) => {
    positions.push(p.x, p.y, p.z);
    colors.push(color.r * shine, color.g * shine, color.b * shine);
  };
  const thread = (a: Vector3, b: Vector3, color: Color) => {
    fibers.push(a.x, a.y, a.z, b.x, b.y, b.z);
    fiberColors.push(color.r, color.g, color.b, color.r, color.g, color.b);
  };

  const root = point(0.14, -2.55, -0.25);
  const moss = new Color("#557745");
  const leafLight = new Color("#aabf73");
  function stem(end: Vector3, bend: number) {
    for (let i = 0; i < 1150 * density; i++) {
      const t = random();
      const a = random() * TAU;
      const p = root.clone().lerp(end, t);
      p.x += Math.sin(t * Math.PI) * bend + Math.cos(a) * (0.034 - t * 0.012);
      p.z += Math.sin(a) * 0.03;
      add(p, moss, 0.34 + 0.75 * random() * (0.45 + 0.55 * Math.max(0, Math.sin(a))));
    }
  }

  function leaf(base: Vector3, length: number, angle: number, tilt: number) {
    const surface = (t: number, v: number) => {
      const width = 0.18 * length * Math.sin(t * Math.PI) ** 1.15;
      const along = length * t;
      return point(
        base.x + Math.cos(angle) * along - Math.sin(angle) * width * v,
        base.y + Math.sin(angle) * along + Math.cos(angle) * width * v - 0.27 * t * t,
        base.z + tilt * t + 0.12 * Math.sin(t * Math.PI) - v * v * width * 0.7
      );
    };
    for (let i = 0; i < 1300 * density; i++) {
      const t = random();
      const v = 2 * random() - 1;
      const color = moss.clone().lerp(leafLight, 0.55 * Math.abs(v) ** 3 + 0.24 * Math.exp(-v * v * 100));
      add(surface(t, v), color, 0.42 + random() * 0.62);
    }
    for (let i = 0; i < 24; i++) thread(surface(i / 24, 0), surface((i + 1) / 24, 0), leafLight);
  }

  function bloom(center: Vector3, axis: Vector3, radius: number, phase: number, shade: string, bend: number) {
    stem(center, bend);
    const orientation = new Quaternion().setFromUnitVectors(forward, axis.normalize());
    const world = (p: Vector3) => p.applyQuaternion(orientation).multiplyScalar(radius).add(center);
    const rose = new Color(shade);
    const wine = new Color("#700e32");
    const nectar = new Color("#c7b460");

    for (let petal = 0; petal < 6; petal++) {
      const angle = phase + petal * TAU / 6;
      const size = (petal % 2 ? 0.91 : 1.08) * (0.94 + 0.12 * random());
      const ruffle = random() * TAU;
      const curl = 0.33 + 0.44 * random();
      const surface = (t: number, across: number) => {
        const width = (petal % 2 ? 0.22 : 0.34) * Math.sin(Math.PI * t ** 0.79) ** 0.82;
        const x = size * (0.035 + t * (0.78 + 0.29 * t));
        const y = across * width + 0.13 * t * t * Math.sin(ruffle);
        const edge = across * across;
        const z = 0.57 * Math.sin(t * 2.5) - curl * t ** 4 + width * edge *
          (0.58 + 0.25 * Math.sin(ruffle + t * 28)) + across * t * 0.16 * Math.cos(ruffle);
        return world(point(x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z));
      };
      const freckles = Array.from({ length: 32 }, () => [0.17 + random() * 0.64, (random() - 0.5) * 1.7, 0.045 + 0.065 * random()]);
      for (let i = 0; i < 2200 * density; i++) {
        const t = 0.003 + 0.994 * random();
        const v = 2 * random() - 1;
        const p = surface(t, v);
        const normal = surface(t + 0.002, v).sub(p).cross(surface(t, v + 0.002).sub(p)).normalize();
        const rim = Math.abs(v) ** 10;
        const color = rose.clone().lerp(ivory, rim * 0.75 + 0.12 * t);
        color.lerp(nectar, Math.max(0, 1 - t * 3.9) * (1 - Math.abs(v) * 0.7));
        if (freckles.some(([u, w, spread]) => ((t - u) * 4.7) ** 2 + (v - w) ** 2 < spread ** 2)) color.lerp(wine, 0.85);
        const vein = 1 + 0.16 * Math.cos(v * 24 - t * 2) * (1 - rim);
        const luster = (0.45 + 0.69 * Math.abs(normal.dot(light))) * (0.62 + 0.63 * random());
        add(p, color, vein * luster * (random() < 0.018 ? 1.6 : 1));
      }
      for (const v of [-0.99, -0.47, 0, 0.47, 0.99]) {
        for (let i = 2; i < 32; i++) {
          const color = v === 0 ? nectar : Math.abs(v) > 0.9 ? ivory : rose;
          thread(surface(i / 33, v), surface((i + 1) / 33, v), color);
        }
      }
      for (let i = 0; i < 75 * density; i++) {
        const t = 0.14 + random() * 0.8;
        const edge = random() < 0.5 ? -1 : 1;
        const p = surface(t, edge);
        const tip = surface(t + 0.025 * random(), edge * (1.03 + 0.13 * random()));
        tip.z += 0.018 + random() * 0.043;
        thread(p, tip, ivory);
      }
    }

    for (let filament = 0; filament < 7; filament++) {
      const angle = phase + filament * TAU / 6;
      const middle = filament === 6;
      const spread = middle ? 0.06 : 0.22 + random() * 0.15;
      const length = middle ? 0.91 : 0.65 + 0.16 * random();
      const position = (t: number, dx = 0, dy = 0, dz = 0) => world(point(
        Math.cos(angle) * spread * t ** 1.55 + dx,
        Math.sin(angle) * spread * t ** 1.55 + dy,
        t * length + dz
      ));
      for (let i = 0; i < 130 * density; i++) {
        const a = random() * TAU;
        add(position(random(), Math.cos(a) * 0.013, Math.sin(a) * 0.013), nectar, 0.64 + 0.44 * random());
      }
      for (let i = 0; i < 95 * density; i++) {
        const a = random() * TAU;
        add(position(1, Math.cos(a) * 0.056 * random(), Math.sin(a) * 0.023 * random(), (random() - 0.5) * 0.043), middle ? nectar : pollen, 0.52 + 0.52 * random());
      }
    }
  }

  bloom(point(-0.59, 1.26, -0.27), point(-0.48, 0.31, 0.84), 1.04, 0.27, "#eb577c", -0.50);
  bloom(point(0.53, 0.54, 0.47), point(0.26, 0.07, 0.96), 1.24, 0.64, "#e8356a", 0.28);
  bloom(point(-0.62, -0.69, 0.28), point(-0.4, -0.31, 0.85), 0.96, 0.38, "#d73f64", -0.21);
  const bud = point(0.64, 1.42, -0.46);
  stem(bud, 0.09);
  for (let i = 0; i < 1650 * density; i++) {
    const t = random();
    const angle = random() * TAU;
    const width = 0.15 * Math.sin(Math.PI * t) ** 0.66 * (1 + 0.09 * Math.cos(angle * 6));
    const color = moss.clone().lerp(ivory, 0.22 + 0.46 * t);
    add(point(bud.x + 0.35 * t + Math.cos(angle) * width, bud.y + 0.92 * t, bud.z + Math.sin(angle) * width), color, 0.50 + 0.53 * random());
  }
  leaf(point(0.36, -0.4, -0.38), 1.35, 0.37, 0.3);
  leaf(point(-0.28, -0.92, -0.4), 1.37, 2.73, 0.12);
  leaf(point(0.26, -1.43, -0.23), 1.18, 0.68, 0.36);
  leaf(point(0.14, -1.93, -0.12), 1.10, 2.72, 0.57);

  const dust: number[] = [];
  for (let i = 0; i < 235; i++) {
    dust.push((random() - 0.5) * 7, (random() - 0.5) * 5.9, (random() - 0.5) * 2.5);
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors),
    fibers: new Float32Array(fibers), fiberColors: new Float32Array(fiberColors), dust: new Float32Array(dust) };
}
