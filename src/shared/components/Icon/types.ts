import type { SVGProps } from 'react';

import type { ICONS } from './constants';

export type IconName = keyof typeof ICONS;

export type IconProps = SVGProps<SVGSVGElement> & { name: IconName };
