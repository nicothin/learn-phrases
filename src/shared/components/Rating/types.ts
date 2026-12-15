export type RatingProps = {
  minLevel?: number;
  maxLevel?: number;
  level?: number;
  label?: string;
  className?: string;
  onChange?: (level: number) => void;
};
