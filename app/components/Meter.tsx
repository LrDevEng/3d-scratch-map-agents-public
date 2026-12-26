type Props = { value: number; max: number; label: string };

export default function Meter({ value, max, label }: Props) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-[#66b14e]/25"
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className="h-full rounded-full bg-[#66b14e]"
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  );
}
