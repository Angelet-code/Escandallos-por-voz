const COMMAND_PATTERNS = [
  /\bfinali[sz]ar\s+(el\s+)?escandallo\b/i,
  /\bterminar\s+(el\s+)?escandallo\b/i,
  /\bacabar\s+(el\s+)?escandallo\b/i,
  /\bfin\s+del\s+escandallo\b/i,
  /\bfinal\s+del\s+escandallo\b/i,
];

export function normalizeForCommand(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function containsFinishCommand(text: string): boolean {
  const normalized = normalizeForCommand(text);
  return COMMAND_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function removeFinishCommand(text: string): string {
  let cleaned = normalizeForCommand(text);

  COMMAND_PATTERNS.forEach((pattern) => {
    cleaned = cleaned.replace(pattern, ' ');
  });

  return cleaned.replace(/\s+/g, ' ').trim();
}
