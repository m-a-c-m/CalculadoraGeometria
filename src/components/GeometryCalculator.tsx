"use client";

import { useId, useState } from "react";
import {
  calculateGeometry, geometryShapes, geometryUnits, metricPower,
  type GeometryShape, type GeometryUnit,
} from "@/lib/geometry";

const copy = {
  es: {
    shape: "Figura", flat: "Figuras planas", solid: "Cuerpos geométricos",
    from: "Unidad de las medidas", to: "Unidad del resultado",
    dimensions: "Medidas", results: "Resultados", sketch: "Esquema sin escala",
    rounding: "Resultados decimales con hasta 12 cifras significativas.",
    semiperimeter: "s = (a + b + c) / 2 es el semiperímetro.",
    shapes: { square: "Cuadrado", rectangle: "Rectángulo", triangle: "Triángulo", circle: "Círculo", cube: "Cubo", cuboid: "Prisma rectangular", sphere: "Esfera", cylinder: "Cilindro", cone: "Cono" },
    fields: { a: "Lado", b: "Lado", c: "Lado", r: "Radio", h: "Altura" },
    unitNames: { mm: "milímetros", cm: "centímetros", m: "metros", km: "kilómetros", in: "pulgadas", ft: "pies", yd: "yardas", mi: "millas" },
    metrics: { perimeter: "Perímetro", area: "Área", surface: "Superficie total", volume: "Volumen" },
    errors: {
      missing: "Introduce una medida.",
      number: "Introduce un número con coma o punto decimal, sin separadores de miles.",
      positive: "La medida debe ser mayor que cero.",
      range: "La medida debe estar entre 10⁻⁵⁰ y 10⁵⁰ y tener como máximo 64 caracteres.",
      triangle: "La suma de los dos lados menores debe superar el lado mayor.",
    },
  },
  en: {
    shape: "Shape", flat: "Plane shapes", solid: "Solids",
    from: "Measurement unit", to: "Result unit",
    dimensions: "Dimensions", results: "Results", sketch: "Sketch not to scale",
    rounding: "Decimal results use up to 12 significant digits.",
    semiperimeter: "s = (a + b + c) / 2 is the semiperimeter.",
    shapes: { square: "Square", rectangle: "Rectangle", triangle: "Triangle", circle: "Circle", cube: "Cube", cuboid: "Rectangular prism", sphere: "Sphere", cylinder: "Cylinder", cone: "Cone" },
    fields: { a: "Side", b: "Side", c: "Side", r: "Radius", h: "Height" },
    unitNames: { mm: "millimetres", cm: "centimetres", m: "metres", km: "kilometres", in: "inches", ft: "feet", yd: "yards", mi: "miles" },
    metrics: { perimeter: "Perimeter", area: "Area", surface: "Total surface area", volume: "Volume" },
    errors: {
      missing: "Enter a measurement.",
      number: "Enter a number with a decimal point or comma, without thousands separators.",
      positive: "The measurement must be greater than zero.",
      range: "The measurement must be between 10⁻⁵⁰ and 10⁵⁰ and have at most 64 characters.",
      triangle: "The sum of the two shorter sides must exceed the longest side.",
    },
  },
};

const diagrams = {
  square: { outline: "M65 19H153V107H65Z", labels: [["a", 109, 123]] },
  rectangle: { outline: "M42 34H176V104H42Z", labels: [["a", 109, 120], ["b", 189, 74]] },
  triangle: { outline: "M39 106L90 22L182 106Z", labels: [["a", 110, 122], ["b", 145, 60], ["c", 53, 61]] },
  circle: { outline: "M155 66a46 46 0 1 0-92 0a46 46 0 1 0 92 0Z", guides: "M109 66H155", labels: [["r", 131, 59]] },
  cube: { outline: "M60 45L95 20H159V86L124 111H60ZM60 45H124L159 20M124 45V111", labels: [["a", 92, 126]] },
  cuboid: { outline: "M42 46L81 18H179V79L140 107H42ZM42 46H140L179 18M140 46V107", labels: [["a", 91, 123], ["b", 169, 105], ["h", 29, 82]] },
  sphere: { outline: "M155 66a46 46 0 1 0-92 0a46 46 0 1 0 92 0ZM63 66Q109 92 155 66", guides: "M63 66Q109 40 155 66M109 66H155", labels: [["r", 131, 59]] },
  cylinder: { outline: "M56 35a53 15 0 1 0 106 0a53 15 0 1 0-106 0ZM56 35V95Q56 110 109 110T162 95V35", guides: "M56 95Q56 80 109 80T162 95M109 35H162", labels: [["r", 135, 32], ["h", 174, 70]] },
  cone: { outline: "M56 96L109 17L162 96Q162 111 109 111T56 96Z", guides: "M56 96Q56 81 109 81T162 96M109 17V96H162", labels: [["r", 135, 106], ["h", 101, 69]] },
} satisfies Record<GeometryShape, { outline: string; guides?: string; labels: [string, number, number][] }>;

const shapes = Object.keys(geometryShapes) as GeometryShape[];
const units = Object.keys(geometryUnits) as GeometryUnit[];
const control = "min-h-11 w-full rounded-lg border border-white/40 bg-background px-3 py-2 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

export default function GeometryCalculator({ locale }: { locale?: string }) {
  const language = locale === "en" ? "en" : "es";
  const t = copy[language];
  const id = useId();
  const [shape, setShape] = useState<GeometryShape>("square");
  const [values, setValues] = useState<string[]>(["5"]);
  const [from, setFrom] = useState<GeometryUnit>("cm");
  const [to, setTo] = useState<GeometryUnit>("cm");
  const result = calculateGeometry(shape, values, from, to);
  const diagram = diagrams[shape];
  const error = result.ok ? null : t.errors[result.error];
  const errorField = result.ok ? undefined : result.field;

  function format(value: number) {
    return new Intl.NumberFormat(language, {
      maximumSignificantDigits: 12,
      notation: value < 0.000001 || value >= 1e12 ? "scientific" : "standard",
    }).format(value);
  }

  return (
    <div className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <label className="block space-y-1 text-sm font-medium">
            <span>{t.shape}</span>
            <select className={control} value={shape} onChange={(event) => {
              const next = event.target.value as GeometryShape;
              setShape(next);
              setValues(geometryShapes[next].dimensions.map((_, index) => ["5", "4", "3"][index]));
            }}>
              {[t.flat, t.solid].map((label, index) => (
                <optgroup key={label} label={label}>
                  {shapes.filter((key) => ("solid" in geometryShapes[key]) === Boolean(index))
                    .map((key) => <option key={key} value={key}>{t.shapes[key]}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <fieldset className="space-y-2" aria-describedby={errorField === undefined && error ? `${id}-error` : undefined}>
            <legend className="text-sm font-medium">{t.dimensions}</legend>
            {geometryShapes[shape].dimensions.map((field, index) => (
              <label key={field} className="flex items-center justify-between gap-2 text-sm">
                <span>{t.fields[field]} ({field})</span>
                <input className={`${control} max-w-36`} type="text" inputMode="decimal" autoComplete="off"
                  spellCheck={false} value={values[index] ?? ""}
                  aria-invalid={errorField === index}
                  aria-describedby={errorField === index ? `${id}-error` : undefined}
                  onChange={(event) => setValues(values.map((value, i) => i === index ? event.target.value : value))} />
              </label>
            ))}
          </fieldset>
        </div>
        <figure className="grid content-center rounded-xl border border-white/10 bg-background p-3 text-center">
          <svg viewBox="0 0 218 133" className="mx-auto h-40 max-w-full text-primary" aria-hidden="true">
            <path d={diagram.outline} fill="currentColor" fillOpacity=".08" stroke="currentColor" strokeWidth="2" />
            {"guides" in diagram && <path d={diagram.guides} fill="none" stroke="currentColor" strokeDasharray="4 3" />}
            {diagram.labels.map(([label, x, y]) => (
              <text key={label} x={x} y={y} textAnchor="middle" fill="currentColor" className="text-xs">{label}</text>
            ))}
          </svg>
          <figcaption className="text-sm text-muted-foreground">{t.shapes[shape]} · {t.sketch}</figcaption>
        </figure>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {([{ label: t.from, value: from, set: setFrom }, { label: t.to, value: to, set: setTo }]).map(({ label, value, set }) => (
          <label key={label} className="block space-y-1 text-sm font-medium">
            <span>{label}</span>
            <select className={control} value={value} onChange={(event) => set(event.target.value as GeometryUnit)}>
              {units.map((unit) => <option key={unit} value={unit}>{t.unitNames[unit]} ({unit})</option>)}
            </select>
          </label>
        ))}
      </div>
      <section aria-labelledby={`${id}-results`} className="space-y-2">
        <h2 id={`${id}-results`} className="font-semibold">{t.results}</h2>
        <div aria-live="polite" aria-atomic="true">
          {result.ok ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              {result.measures.map(([metric, formula, value]) => (
                <div key={metric} className="min-w-0 rounded-xl border border-white/10 bg-background p-3">
                  <dt className="text-sm text-muted-foreground">{t.metrics[metric]}</dt>
                  <dd className="break-words text-xl font-semibold tabular-nums">{format(value)} {to}{["", "", "²", "³"][metricPower[metric]]}</dd>
                  <dd className="mt-1 break-words font-mono text-sm">{formula}</dd>
                </div>
              ))}
            </dl>
          ) : <p id={`${id}-error`} className="text-sm text-red-300">{error}</p>}
        </div>
        {shape === "triangle" && <p className="text-sm text-muted-foreground">{t.semiperimeter}</p>}
        {result.ok && <p className="text-sm text-muted-foreground">{t.rounding}</p>}
      </section>
    </div>
  );
}
