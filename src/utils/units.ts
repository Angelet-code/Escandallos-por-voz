export interface UnitMatch {
  canonical: string;
  pattern: RegExp;
}

export const UNIT_MATCHES: UnitMatch[] = [
  { canonical: 'g', pattern: /\b(g|gr|grs|gramo|gramos)\b/i },
  { canonical: 'kg', pattern: /\b(kg|kilo|kilos|kilogramo|kilogramos)\b/i },
  { canonical: 'ml', pattern: /\b(ml|mililitro|mililitros)\b/i },
  { canonical: 'l', pattern: /\b(l|litro|litros)\b/i },
  { canonical: 'ud', pattern: /\b(unidad|unidades|pieza|piezas)\b/i },
  { canonical: 'cda', pattern: /\b(cucharada|cucharadas|cda|cdas)\b/i },
  { canonical: 'cdta', pattern: /\b(cucharadita|cucharaditas|cdta|cdtas)\b/i },
];

export const IMPRECISE_QUANTITY_PATTERNS = [
  /\bun\s+chorrito\b/i,
  /\buna\s+pizca\b/i,
  /\bun\s+punado\b/i,
  /\bun\s+puñado\b/i,
  /\bal\s+gusto\b/i,
  /\bcantidad\s+necesaria\b/i,
  /\bc\/s\b/i,
];

export function findCanonicalUnit(text: string): string | undefined {
  return UNIT_MATCHES.find((unit) => unit.pattern.test(text))?.canonical;
}
