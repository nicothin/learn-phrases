import type { MenuProps } from './types';

import './Menu.css';

export function Menu({ items, className }: MenuProps) {
  return (
    <ul className={['menu', className].filter(Boolean).join(' ')}>
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
