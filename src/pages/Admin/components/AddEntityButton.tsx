import { Button, Icon } from '@shared/components';
import type { AddEntityButtonProps } from './types';

export function AddEntityButton({ onClick, label, className }: AddEntityButtonProps) {
  return (
    <Button className={className} circle onClick={onClick} aria-label={label} title="Add">
      <Icon name="plus" />
    </Button>
  );
}
