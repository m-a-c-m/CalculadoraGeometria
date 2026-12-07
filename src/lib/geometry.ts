export const geometryUnits = {
  mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344,
} as const;

export type GeometryUnit = keyof typeof geometryUnits;
export type Metric = "perimeter" | "area" | "surface" | "volume";
export const metricPower = { perimeter: 1, area: 2, surface: 2, volume: 3 } as const;

type Dimension = "a" | "b" | "c" | "r" | "h";
type Measure = [metric: Metric, formula: string, value: number];
type Shape = {
  dimensions: readonly Dimension[];
  solid?: true;
  measures: (values: number[], triangleGap: number) => Measure[];
};

const pi = Math.PI;

export const geometryShapes = {
  square: {
    dimensions: ["a"],
    measures: ([a]) => [["perimeter", "4a", 4 * a], ["area", "a²", a ** 2]],
  },
  rectangle: {
    dimensions: ["a", "b"],
    measures: ([a, b]) => [["perimeter", "2(a + b)", 2 * (a + b)], ["area", "ab", a * b]],
  },
  triangle: {
    dimensions: ["a", "b", "c"],
    measures: ([a, b, c], gap) => {
      const [x, y, z] = [a, b, c].sort((left, right) => right - left);
      // Rearranged Heron's formula with the smallest factor computed in decimal.
      const area = Math.sqrt((x + (y + z)) * gap * (2 * z - gap) * (x + (y - z))) / 4;
      return [["perimeter", "a + b + c", a + b + c], ["area", "√(s(s − a)(s − b)(s − c))", area]];
    },
  },
  circle: {
    dimensions: ["r"],
    measures: ([r]) => [["perimeter", "2πr", 2 * pi * r], ["area", "πr²", pi * r ** 2]],
  },
  cube: {
    dimensions: ["a"],
    solid: true,
    measures: ([a]) => [["surface", "6a²", 6 * a ** 2], ["volume", "a³", a ** 3]],
  },
  cuboid: {
    dimensions: ["a", "b", "h"],
    solid: true,
    measures: ([a, b, h]) => [["surface", "2(ab + ah + bh)", 2 * (a * b + a * h + b * h)], ["volume", "abh", a * b * h]],
  },
  sphere: {
    dimensions: ["r"],
    solid: true,
    measures: ([r]) => [["surface", "4πr²", 4 * pi * r ** 2], ["volume", "4πr³ / 3", 4 * pi * r ** 3 / 3]],
  },
  cylinder: {
    dimensions: ["r", "h"],
    solid: true,
    measures: ([r, h]) => [["surface", "2πr(r + h)", 2 * pi * r * (r + h)], ["volume", "πr²h", pi * r ** 2 * h]],
  },
  cone: {
    dimensions: ["r", "h"],
    solid: true,
    measures: ([r, h]) => [["surface", "πr(r + √(r² + h²))", pi * r * (r + Math.hypot(r, h))], ["volume", "πr²h / 3", pi * r ** 2 * h / 3]],
  },
} satisfies Record<string, Shape>;

export type GeometryShape = keyof typeof geometryShapes;
export type GeometryError = "missing" | "number" | "positive" | "range" | "triangle";
type GeometryResult =
  | { ok: false; error: GeometryError; field?: number }
  | { ok: true; measures: Measure[] };

function triangleGap(decimals: string[]) {
  const parts = decimals.map((value) => {
    const [mantissa, exponent = "0"] = value.toLowerCase().split("e");
    const [whole, fraction = ""] = mantissa.split(".");
    return { integer: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
  });
  const scale = Math.min(...parts.map(({ power }) => power));
  const [a, b, c] = parts
    .map(({ integer, power }) => integer * BigInt(10) ** BigInt(power - scale))
    .sort((left, right) => (left < right ? -1 : Number(left > right)));
  return Number(`${a + b - c}e${scale}`);
}

export function calculateGeometry(shape: GeometryShape, inputs: string[], from: GeometryUnit, to: GeometryUnit): GeometryResult {
  const definition: Shape = geometryShapes[shape];
  const decimals = definition.dimensions.map((_, index) => (inputs[index] ?? "").trim().replace(",", "."));
  const values: number[] = [];

  for (const [field, decimal] of decimals.entries()) {
    if (!decimal) return { ok: false, error: "missing", field };
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(decimal)) {
      return { ok: false, error: "number", field };
    }
    const value = Number(decimal);
    if (value < 0 || !/[1-9]/.test(decimal.split(/e/i)[0])) return { ok: false, error: "positive", field };
    if (decimal.length > 64 || value < 1e-50 || value > 1e50) return { ok: false, error: "range", field };
    values.push(value);
  }

  const gap = shape === "triangle" ? triangleGap(decimals) : 0;
  if (shape === "triangle" && gap <= 0) return { ok: false, error: "triangle" };

  const factor = geometryUnits[from] / geometryUnits[to];
  const measures = definition.measures(values, gap).map<Measure>(
    ([metric, formula, value]) => [metric, formula, value * factor ** metricPower[metric]],
  );
  return { ok: true, measures };
}
