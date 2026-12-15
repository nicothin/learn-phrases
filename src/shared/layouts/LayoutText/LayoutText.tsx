import type { LayoutTextProps } from './types';

import './layout-text.css';

export function LayoutText({ children, className }: LayoutTextProps) {
  return <div className={`layout-text${className ? ` ${className}` : ''}`}>{children}</div>;
}
