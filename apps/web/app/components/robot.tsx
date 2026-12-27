/** Robot QC dari banner GitHub. Hiasan saja, jadi alt dikosongkan. */
export function Robot({ className = "w-[39px]" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- gambar pixel 280 byte, optimasi Next malah mengaburkannya
    <img
      src="/pixel/robot.png"
      alt=""
      width={13}
      height={17}
      className={`pixel-art h-auto shrink-0 ${className}`}
    />
  );
}
