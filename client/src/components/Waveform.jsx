const heights = Array.from({ length: 64 }, (_, i) => 18 + Math.abs(Math.sin(i * 0.7) * 52 + Math.sin(i * 0.23) * 30));

export default function Waveform({ progress = 1, live = false, label }) {
  return (
    <div
      className={live ? "wave live" : "wave"}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(progress * 100) : undefined}
      aria-hidden={label ? undefined : true}
    >
      {heights.map((height, i) => (
        <span
          key={i}
          className={i / heights.length < progress ? "on" : ""}
          style={{ height: `${Math.min(height, 100)}%`, animationDelay: `${(i % 12) * 80}ms` }}
        />
      ))}
    </div>
  );
}
