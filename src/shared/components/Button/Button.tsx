import type { ButtonProps } from './types';

import './Button.css';

export function Button({
  variant = 'default',
  size,
  circle,
  type = 'button',
  className = '',
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    variant !== 'default' && `btn--${variant}`,
    circle && 'btn--circle',
    size && `btn--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <button type={type} className={classes} {...rest} />;
}
