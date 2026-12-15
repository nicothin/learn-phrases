import type { ParsedMeaning } from '../../domain/types';

export type BlockError = {
  blockIndex: number;
  rawText: string;
  error: string;
};

export type ImportParseResult = {
  meanings: ParsedMeaning[];
  errors: BlockError[];
};
