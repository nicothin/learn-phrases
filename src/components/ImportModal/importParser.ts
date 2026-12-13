import { CEFR_VALUES, POS_VALUES, type CefrLevel, type PartOfSpeech } from '../../constants';
import type { ParsedExample, ParsedMeaning } from '../../domain/import';

export interface BlockError {
  blockIndex: number;
  rawText: string;
  error: string;
}

export interface ImportParseResult {
  meanings: ParsedMeaning[];
  errors: BlockError[];
}

const DESC_MARKER = '=';
const DESC_PLACEHOLDER_PREFIX = '\x00DESC_';
const DESC_PLACEHOLDER_SUFFIX = '\x00';

function splitRawBlocks(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);
}

function extractDescriptionRegions(text: string): { cleanText: string; descriptions: string[] } {
  const lines = text.split('\n');
  const markers: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    if (lines[i]?.trim() === DESC_MARKER) {
      markers.push(i);
    }
  }

  const pairCount = Math.floor(markers.length / 2);
  const pairs: [number, number][] = [];
  for (let i = 0; i < pairCount; i += 1) {
    const start = markers[i * 2];
    const end = markers[i * 2 + 1];

    if (start === undefined || end === undefined) continue;

    pairs.push([start, end]);
  }

  if (pairs.length === 0) {
    return { cleanText: text, descriptions: [] };
  }

  const descriptions: string[] = [];
  const resultLines: string[] = [];
  let lastIndex = 0;

  for (const [start, end] of pairs) {
    resultLines.push(...lines.slice(lastIndex, start));

    const descContent = lines.slice(start + 1, end).join('\n');
    descriptions.push(descContent);
    resultLines.push(`${DESC_PLACEHOLDER_PREFIX}${descriptions.length - 1}${DESC_PLACEHOLDER_SUFFIX}`);
    lastIndex = end + 1;
  }

  resultLines.push(...lines.slice(lastIndex));

  return { cleanText: resultLines.join('\n'), descriptions };
}

function restoreRawText(raw: string, descriptions: string[]): string {
  let result = raw;
  for (let i = 0; i < descriptions.length; i++) {
    const placeholder = `${DESC_PLACEHOLDER_PREFIX}${i}${DESC_PLACEHOLDER_SUFFIX}`;
    result = result.replace(
      placeholder,
      `${DESC_MARKER}\n${descriptions[i]}\n${DESC_MARKER}`,
    );
  }
  return result;
}

export function parseImportText(text: string): ImportParseResult {
  const { cleanText, descriptions } = extractDescriptionRegions(text);
  const rawBlocks = splitRawBlocks(cleanText);
  const meanings: ParsedMeaning[] = [];
  const errors: BlockError[] = [];

  for (const [blockIndex, raw] of rawBlocks.entries()) {
    const contentLines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (contentLines.length === 0) continue;

    if (contentLines.length < 4) {
      errors.push({
        blockIndex,
        rawText: restoreRawText(raw, descriptions),
        error: 'Block must have at least 4 lines: lemma, translation, pos|cefr, and at least 1 example',
      });
      continue;
    }

    const lemma = contentLines[0] ?? '';
    const translation = contentLines[1] ?? '';
    const meta = contentLines[2] ?? '';

    if (!lemma) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: 'Lemma is empty' });
      continue;
    }

    if (!translation) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: 'Translation is empty' });
      continue;
    }

    const separatorIndex = meta.indexOf('|');
    if (separatorIndex === -1) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: `Expected "pos|cefrLevel" format, got "${meta}"` });
      continue;
    }

    const pos = meta.slice(0, separatorIndex) as PartOfSpeech;
    const cefrLevel = meta.slice(separatorIndex + 1);

    if (!POS_VALUES.includes(pos)) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: `Invalid part of speech "${pos}"` });
      continue;
    }

    if (!CEFR_VALUES.has(cefrLevel)) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: `Invalid CEFR level "${cefrLevel}"` });
      continue;
    }

    let description: string | undefined;
    let exampleStartIndex = 3;
    const fourthLine = contentLines[3] ?? '';

    if (fourthLine.startsWith(DESC_PLACEHOLDER_PREFIX) && fourthLine.endsWith(DESC_PLACEHOLDER_SUFFIX)) {
      const descIndex = Number(fourthLine.slice(DESC_PLACEHOLDER_PREFIX.length, -DESC_PLACEHOLDER_SUFFIX.length));
      description = descriptions[descIndex];
      exampleStartIndex = 4;
    }

    const exampleLines = contentLines.slice(exampleStartIndex);
    const examples: ParsedExample[] = [];
    let examplesHaveError = false;

    for (const el of exampleLines) {
      const sepMatch = el.match(/^(.*?)\s*---\s*(.*)$/);

      if (!sepMatch) {
        errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: `Example "${el}" missing separator " --- "` });
        examplesHaveError = true;
        continue;
      }

      const exText = (sepMatch[1] ?? '').trim();
      const exTranslation = (sepMatch[2] ?? '').trim();

      if (!exText) {
        errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: 'Example text is empty' });
        examplesHaveError = true;
        continue;
      }

      if (!exTranslation) {
        errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: 'Example translation is empty' });
        examplesHaveError = true;
        continue;
      }

      examples.push({ text: exText, translation: exTranslation });
    }

    if (examplesHaveError) continue;

    if (examples.length === 0) {
      errors.push({ blockIndex, rawText: restoreRawText(raw, descriptions), error: 'At least 1 example is required' });
      continue;
    }

    meanings.push({
      lemma,
      translation,
      description,
      pos,
      cefrLevel: cefrLevel as CefrLevel,
      examples,
    });
  }

  return { meanings, errors };
}
