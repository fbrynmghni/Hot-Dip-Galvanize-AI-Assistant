/** Bingkai jendela ala desktop awal 2000-an. Tiga kotak di kanan hanya hiasan. */
export function PixelWindow({
  title,
  className = "",
  children,
}: {
  title?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`pixel-window ${className}`}>
      <div className="pixel-titlebar">
        <div className="truncate">{title}</div>
        <span className="flex shrink-0 gap-1" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      {children}
    </div>
  );
}
