import type { PropsWithChildren } from 'react';

export type ErrorBoundaryProps = PropsWithChildren<{
  /** Changing the key clears the captured error, e.g. on navigation. */
  resetKey?: string;
}>;

export type ErrorBoundaryState = {
  error: Error | null;
};
