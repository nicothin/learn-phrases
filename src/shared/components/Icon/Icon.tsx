import { ICONS } from './constants';
import type { IconProps } from './types';

export const Icon = ({ name, width = 18, height = 18, ...rest }: IconProps) => {
  const Component = ICONS[name];

  return <Component width={width} height={height} {...rest} />;
};
