export const planets = {
  earth: { title: 'Earth', g: 9.81 },
  moon: { title: 'Moon', g: 1.62 },
  mars: { title: 'Mars', g: 3.71 },
};
export type Planet = keyof typeof planets;
export type Mode = 'projectile' | 'pendulum' | 'spring';
export type Vars = [number, number, number];
export type Field = { name: string; unit: string; min: number; max: number; step: number };
export type Setup = { mode: Mode; planet: Planet; values: Vars; path: boolean; vectors: boolean; grid: boolean };
export type Snapshot = { id: string; created: number; name: string; setup: Setup };
type Info = {
  title: string; detail: string; values: Vars; fields: Field[];
  metrics: [string, string][]; formula: string; explanation: string; challenge: string; example: Vars;
};
const gravity = { name: 'Gravity', unit: 'm/s²', min: 1, max: 25, step: 0.01 };
export const labs: Record<Mode, Info> = {
  projectile: {
    title: 'Projectile Motion', detail: 'Explore launch angles, speed and gravity.',
    values: [45, 25, 9.81],
    fields: [
      { name: 'Launch angle', unit: '°', min: 5, max: 85, step: 1 },
      { name: 'Initial speed', unit: 'm/s', min: 5, max: 50, step: 1 },
      gravity,
    ],
    metrics: [['Range', 'm'], ['Max height', 'm'], ['Flight time', 's']],
    formula: 'R = v₀² sin(2θ) / g',
    explanation: 'After launch, horizontal speed stays constant. Gravity reduces vertical velocity until the ball reaches its highest point, then pulls it back down. With no air resistance and level ground, 45° gives the longest range.',
    challenge: 'Try a 30° launch, then change only the angle to 60°. Both land at the same distance. Which stays in the air longer?',
    example: [30, 25, 9.81],
  },
  pendulum: {
    title: 'Simple Pendulum', detail: 'Explore the rhythm of a swinging bob.',
    values: [35, 2, 9.81],
    fields: [
      { name: 'Release angle', unit: '°', min: 5, max: 75, step: 1 },
      { name: 'Length', unit: 'm', min: 0.5, max: 5, step: 0.1 },
      gravity,
    ],
    metrics: [['Period', 's'], ['Peak speed', 'm/s'], ['Vertical drop', 'm']],
    formula: 'T ≈ 2π √(L / g)',
    explanation: 'A longer string means a slower swing. The formula above works for small angles. The simulation also accounts for the longer period at large angles, using conservation of energy with no friction.',
    challenge: 'Start with a 1 m string at 10°. Increase its length to 4 m and check how the period doubles.',
    example: [10, 1, 9.81],
  },
  spring: {
    title: 'Spring Oscillator', detail: 'See how mass and stiffness affect a spring.',
    values: [1.5, 20, 2],
    fields: [
      { name: 'Amplitude', unit: 'm', min: 0.1, max: 3, step: 0.1 },
      { name: 'Stiffness', unit: 'N/m', min: 5, max: 80, step: 1 },
      { name: 'Mass', unit: 'kg', min: 0.5, max: 10, step: 0.1 },
    ],
    metrics: [['Period', 's'], ['Peak speed', 'm/s'], ['Energy', 'J']],
    formula: 'T = 2π √(m / k)',
    explanation: 'The horizontal restoring force is proportional to displacement and points toward equilibrium. Without friction, energy moves between elastic and kinetic forms. Only mass and stiffness set the period.',
    challenge: 'Start at 1 m amplitude. Double it and watch the energy quadruple while the period stays the same.',
    example: [1, 20, 2],
  },
};
export function initial(mode: Mode): Setup {
  return { mode, planet: 'earth', values: [...labs[mode].values], path: true, vectors: false, grid: false };
}
export function calculate({mode, values: [a, b, c]}: Setup) {
  const theta = a * Math.PI / 180;
  switch (mode) {
    case 'projectile': {
      const vx = b * Math.cos(theta), vy = b * Math.sin(theta);
      const period = 2 * vy / c, range = vx * period, height = vy ** 2 / (2 * c);
      return { period, results: [range, height, period], vx, vy };
    }
    case 'pendulum': {
      // Complete elliptic integral via the arithmetic–geometric mean.
      let x = 1, y = Math.cos(theta / 2);
      for (let i = 0; i < 5; i++) [x, y] = [(x + y) / 2, Math.sqrt(x * y)];
      const period = 2 * Math.PI * Math.sqrt(b / c) / x;
      const drop = b * (1 - Math.cos(theta));
      return { period, results: [period, Math.sqrt(2 * c * drop), drop], vx: 0, vy: 0 };
    }
    case 'spring': {
      const period = 2 * Math.PI * Math.sqrt(c / b);
      return { period, results: [period, a * Math.sqrt(b / c), 0.5 * b * a ** 2], vx: 0, vy: 0 };
    }
  }
}

const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export function isSetup(s: unknown): s is Setup {
  if (!plain(s) || Object.keys(s).length !== 6 ||
      typeof s.mode !== 'string' || !Object.hasOwn(labs, s.mode) ||
      typeof s.planet !== 'string' || !Object.hasOwn(planets, s.planet) ||
      ['grid','path','vectors'].some(k => typeof s[k] !== 'boolean') ||
      !Array.isArray(s.values) || s.values.length !== 3) return false;
  const fields = labs[s.mode as Mode].fields;
  return s.values.every((v, i) => {
    const {min, max, step} = fields[i];
    return Number.isFinite(v) && v >= min && v <= max && Math.abs(v/step - Math.round(v/step)) < 1e-6;
  });
}
export const validId = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9-]{36}$/.test(s);
export function isSnapshot(s: unknown): s is Snapshot {
  return plain(s) && Object.keys(s).length === 4 && validId(s.id) && isSetup(s.setup)
    && typeof s.created === 'number' && Number.isSafeInteger(s.created) && s.created > 0 && s.created < 8640000000000000
    && typeof s.name === 'string' && !!s.name.trim() && s.name.length <= 64;
}
