import { type ChangeEvent, useState } from 'react';

import type { SelectOption, SelectProps } from './types';

import './Select.css';

export const Select = ({
  name,
  label,
  description,
  options = [],
  initialValue = '',
  className,
  onChange,
}: SelectProps) => {
  const [value, setValue] = useState<SelectOption['value']>(initialValue);

  if (options.length === 0) return null;

  const handleChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setValue(e.target.value);
    onChange?.(e.target.value);
  };

  const selectClasses = ['select', className].filter(Boolean).join(' ');

  return (
    <div className={selectClasses}>
      <label className="select__label">
        {label && <span className="select__label-text">{label}</span>}
        <select name={name} className="select__select" onChange={handleChange} value={value}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {description && <div className="select__description text-secondary">{description}</div>}
    </div>
  );
};
