export function ThemeIcon({ name, width, height, className }: {
  name: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  return <span
    aria-hidden="true"
    className={className ? `theme-icon ${className}` : "theme-icon"}
    style={{ width, height, mask: `url("/design/${name}.svg") center / contain no-repeat` }}
  />;
}
