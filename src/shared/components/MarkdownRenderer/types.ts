import type { ReactNode } from 'react';

export type MarkdownRendererProps = {
  children: string;
  inlineSuffix?: ReactNode;
};
