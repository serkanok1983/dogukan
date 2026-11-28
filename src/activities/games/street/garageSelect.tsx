export function move<T>(items: readonly T[], item: T, step: number) {
  return items[(items.indexOf(item) + step + items.length) % items.length];
}

export function Selector({
  name,
  value,
  detail,
  cycle,
}: {
  name: string;
  value: string;
  detail: string;
  cycle: (step: number) => void;
}) {
  return (
    <div className="gf-rally-selector" role="group" aria-label={name}>
      <button
        type="button"
        aria-label={`Önceki ${name}`}
        onClick={() => cycle(-1)}
      >
        ‹
      </button>
      <div aria-live="polite">
        <strong>{value}</strong>
        <span>{detail}</span>
      </div>
      <button
        type="button"
        aria-label={`Sonraki ${name}`}
        onClick={() => cycle(1)}
      >
        ›
      </button>
    </div>
  );
}
