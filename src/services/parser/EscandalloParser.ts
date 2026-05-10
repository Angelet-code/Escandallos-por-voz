import type { IngredienteEscandallo, SegmentoTranscripcion } from '../../types/escandallo';
import { containsFinishCommand, removeFinishCommand } from '../../utils/commandDetection';
import { findCanonicalUnit, IMPRECISE_QUANTITY_PATTERNS } from '../../utils/units';

const NUMBER_WORDS: Record<string, number> = {
  un: 1,
  una: 1,
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  veinte: 20,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
};

export class EscandalloParser {
  parseSegments(segmentos: SegmentoTranscripcion[]): IngredienteEscandallo[] {
    return segmentos
      .flatMap((segment) => this.splitIntoPhrases(segment.text))
      .map((phrase) => phrase.trim())
      .filter(Boolean)
      .filter((phrase) => !containsFinishCommand(phrase))
      .map((phrase) => this.parsePhrase(removeFinishCommand(phrase) || phrase));
  }

  parseTranscript(transcript: string): IngredienteEscandallo[] {
    return this.splitIntoPhrases(transcript)
      .map((phrase) => phrase.trim())
      .filter(Boolean)
      .filter((phrase) => !containsFinishCommand(phrase))
      .map((phrase) => this.parsePhrase(removeFinishCommand(phrase) || phrase));
  }

  private parsePhrase(phrase: string): IngredienteEscandallo {
    const normalized = this.normalize(phrase);
    const imprecise = IMPRECISE_QUANTITY_PATTERNS.find((pattern) => pattern.test(normalized));

    if (imprecise) {
      const ingredient = normalized
        .replace(imprecise, '')
        .replace(/\bde\b/g, ' ')
        .trim();

      return this.createIngredient({
        ingrediente: this.titleCase(ingredient || phrase),
        comentarios: `Cantidad imprecisa: "${phrase.match(imprecise)?.[0] ?? phrase}"`,
        originalText: phrase,
        confidence: ingredient ? 'media' : 'baja',
      });
    }

    const unit = findCanonicalUnit(normalized);
    const numericMatch = normalized.match(/\b(\d+(?:[,.]\d+)?)\b/);
    const wordNumber = Object.entries(NUMBER_WORDS).find(([word]) => new RegExp(`\\b${word}\\b`, 'i').test(normalized));
    const quantity = numericMatch ? Number(numericMatch[1].replace(',', '.')) : wordNumber?.[1];

    if (quantity !== undefined && unit) {
      const ingredient = this.extractIngredient(normalized, numericMatch?.[0] ?? wordNumber?.[0], unit);

      return this.createIngredient({
        ingrediente: this.titleCase(ingredient || phrase),
        cantidad: quantity,
        unidad: unit,
        comentarios: ingredient ? '' : `Revisar ingrediente. Texto original: "${phrase}"`,
        originalText: phrase,
        confidence: ingredient ? 'alta' : 'baja',
      });
    }

    return this.createIngredient({
      ingrediente: '',
      comentarios: `No interpretado con seguridad: "${phrase}"`,
      originalText: phrase,
      confidence: 'baja',
    });
  }

  private splitIntoPhrases(text: string): string[] {
    return text
      .split(/[\n.;]+|,(?=\s*(?:\d|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte|treinta|cuarenta|cincuenta))/i)
      .map((phrase) => phrase.trim())
      .filter(Boolean);
  }

  private extractIngredient(text: string, quantityToken?: string, unit?: string): string {
    if (!quantityToken || !unit) {
      return '';
    }

    const unitAlternatives = {
      g: '(?:g|gr|grs|gramo|gramos)',
      kg: '(?:kg|kilo|kilos|kilogramo|kilogramos)',
      ml: '(?:ml|mililitro|mililitros)',
      l: '(?:l|litro|litros)',
      ud: '(?:unidad|unidades|pieza|piezas)',
      cda: '(?:cucharada|cucharadas|cda|cdas)',
      cdta: '(?:cucharadita|cucharaditas|cdta|cdtas)',
    }[unit];

    const quantityThenIngredient = new RegExp(`\\b${quantityToken}\\s+${unitAlternatives}\\s+(?:de\\s+)?(.+)$`, 'i');
    const ingredientThenQuantity = new RegExp(`^(.+?)\\s+${quantityToken}\\s+${unitAlternatives}\\b`, 'i');

    return (
      text.match(quantityThenIngredient)?.[1] ||
      text.match(ingredientThenQuantity)?.[1] ||
      ''
    )
      .replace(/\b(y|con|mas|más)\b.*$/i, '')
      .trim();
  }

  private normalize(text: string): string {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private titleCase(text: string): string {
    return text
      .split(' ')
      .filter(Boolean)
      .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
      .join(' ');
  }

  private createIngredient(data: Omit<IngredienteEscandallo, 'id'>): IngredienteEscandallo {
    return {
      id: crypto.randomUUID(),
      ...data,
    };
  }
}
