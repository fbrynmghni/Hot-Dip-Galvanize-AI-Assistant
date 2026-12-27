"use client";

import { useId, useRef, useState } from "react";

export interface PixelOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Dropdown bertema pixel. Daftar pilihan milik <select> bawaan digambar oleh
 * sistem operasi, jadi tidak bisa diberi gaya lewat CSS di semua browser.
 *
 * Fokus selalu tinggal di tombol; pilihan yang disorot diumumkan ke pembaca
 * layar lewat aria-activedescendant. Keyboard: panah, Home/End, Enter/Spasi,
 * Esc, dan huruf pertama.
 */
export function PixelSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  /** Dibacakan pembaca layar; tidak ditampilkan. */
  label: string;
  value: T;
  options: readonly PixelOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));
  const [active, setActive] = useState(selected);

  function show() {
    setActive(selected);
    setOpen(true);
  }

  function choose(index: number) {
    onChange(options[index].value);
    setOpen(false);
  }

  function moveTo(index: number) {
    const next = Math.min(options.length - 1, Math.max(0, index));
    setActive(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }

    if (e.key === "ArrowDown") moveTo(active + 1);
    else if (e.key === "ArrowUp") moveTo(active - 1);
    else if (e.key === "Home") moveTo(0);
    else if (e.key === "End") moveTo(options.length - 1);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Escape") setOpen(false);
    else if (e.key.length === 1) {
      // Cari mulai dari pilihan berikutnya, lalu berputar ke awal.
      const order = options.map((_, i) => (active + 1 + i) % options.length);
      const hit = order.find((i) => options[i].label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit !== undefined) moveTo(hit);
    } else return;
    e.preventDefault();
  }

  return (
    <div className={`pixel-ui relative w-fit ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={(e) => {
          // Safari tidak memfokuskan tombol saat diklik; tanpa fokus, onBlur dan
          // keyboard tidak jalan.
          e.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className="flex w-full items-center gap-3 border-2 border-steel-600 bg-ink px-3 py-1 text-left text-steel-100"
      >
        {/* Semua label ditumpuk di sel yang sama supaya lebar tombol tidak
            berubah saat pilihan berganti. */}
        <span className="grid flex-1">
          {options.map((o, i) => (
            <span
              key={o.value}
              aria-hidden={i !== selected}
              className={`col-start-1 row-start-1 whitespace-nowrap ${i === selected ? "" : "invisible"}`}
            >
              {o.label}
            </span>
          ))}
        </span>
        <span className={`pixel-arrow ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <ul
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        hidden={!open}
        // Tanpa ini, menekan mouse di daftar memindahkan fokus dari tombol dan
        // onBlur menutup daftar sebelum klik sempat diproses.
        onMouseDown={(e) => e.preventDefault()}
        className="absolute left-0 top-full z-[5] max-h-64 min-w-full overflow-y-auto border-2 border-steel-600 bg-ink shadow-[4px_4px_0_var(--ink)]"
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === selected}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(i)}
            className={`flex cursor-pointer items-center gap-2 whitespace-nowrap px-3 py-1 ${
              i === active ? "bg-kettle-red text-ink" : "text-steel-100"
            }`}
          >
            <span className={`h-2 w-2 shrink-0 bg-current ${i === selected ? "" : "invisible"}`} aria-hidden="true" />
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
