export function Switch({
  title,
  checked,
  toggle,
}: {
  title: string;
  checked: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className="pr-switch"
      role="switch"
      type="button"
      aria-label={title}
      aria-checked={checked}
      onClick={toggle}
    />
  );
}
