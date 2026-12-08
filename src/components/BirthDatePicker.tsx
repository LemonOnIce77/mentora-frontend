"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const WEEKDAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

interface ParsedDate {
  year: number;
  month: number; // 0-indexed (0 = Januari, 11 = Desember)
  day: number; // 1-31
}

function isValidYMD(year: number, month: number, day: number): boolean {
  if (month < 0 || month > 11 || day < 1 || day > 31) return false;
  const d = new Date(year, month, day);
  return (
    d.getFullYear() === year &&
    d.getMonth() === month &&
    d.getDate() === day
  );
}

/** Mengurai tanggal dari YYYY-MM-DD, DD/MM/YYYY, atau teks Indonesia seperti "14 Agustus 2003". */
export function parseBirthDate(raw?: string | null): ParsedDate | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    if (isValidYMD(y, m, d)) return { year: y, month: m, day: d };
  }

  const slashMatch = /^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/.exec(trimmed);
  if (slashMatch) {
    const d = Number(slashMatch[1]);
    const m = Number(slashMatch[2]) - 1;
    const y = Number(slashMatch[3]);
    if (isValidYMD(y, m, d)) return { year: y, month: m, day: d };
  }

  const textMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (textMatch) {
    const d = Number(textMatch[1]);
    const monthToken = textMatch[2].toLowerCase();
    const m = MONTHS_ID.findIndex(
      (name) =>
        name.toLowerCase() === monthToken ||
        name.toLowerCase().startsWith(monthToken.slice(0, 3)),
    );
    const y = Number(textMatch[3]);
    if (m >= 0 && isValidYMD(y, m, d)) return { year: y, month: m, day: d };
  }

  return null;
}

function toIsoDate(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

export function formatIndonesianBirthDate(raw?: string | null): string {
  const parsed = parseBirthDate(raw);
  if (!parsed) return raw?.trim() || "";
  return `${parsed.day} ${MONTHS_ID[parsed.month]} ${parsed.year}`;
}

interface BirthDatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  error?: string;
  minYear?: number;
  maxDate?: Date;
}

export default function BirthDatePicker({
  id = "birth-date-picker",
  value,
  onChange,
  error,
  minYear = 1955,
  maxDate,
}: BirthDatePickerProps) {
  const today = useMemo(() => {
    const now = maxDate ? new Date(maxDate) : new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, [maxDate]);

  const maxYear = today.getFullYear();
  const parsedValue = useMemo(() => parseBirthDate(value), [value]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(
    parsedValue?.year ?? Math.min(2004, maxYear - 17),
  );
  const [viewMonth, setViewMonth] = useState<number>(parsedValue?.month ?? 0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (parsedValue) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [parsedValue]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y -= 1) {
      list.push(y);
    }
    return list;
  }, [maxYear, minYear]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; disabled: boolean }> = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ day: null, disabled: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const candidate = new Date(viewYear, viewMonth, day);
      candidate.setHours(0, 0, 0, 0);
      cells.push({
        day,
        disabled: candidate.getTime() > today.getTime(),
      });
    }
    return cells;
  }, [viewYear, viewMonth, today]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > minYear) {
        setViewYear((y) => y - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < maxYear) {
        setViewYear((y) => y + 1);
        setViewMonth(0);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    onChange(toIsoDate(viewYear, viewMonth, day));
    setOpen(false);
    triggerRef.current?.focus();
  };

  const displayText = parsedValue
    ? `${parsedValue.day} ${MONTHS_ID[parsedValue.month]} ${parsedValue.year}`
    : value?.trim() || "";

  const isPrevDisabled = viewYear <= minYear && viewMonth === 0;
  const isNextDisabled = viewYear >= maxYear && viewMonth === 11;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-invalid={Boolean(error)}
          onClick={() => setOpen((prev) => !prev)}
          className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border bg-surface px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:border-primary ${
            error
              ? "border-danger bg-danger-tint/40"
              : open
                ? "border-primary ring-2 ring-primary-accent/20"
                : "border-line hover:border-line-strong"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Calendar
              aria-hidden="true"
              className={`size-4 shrink-0 ${
                displayText ? "text-primary" : "text-ink-muted"
              }`}
            />
            <span
              className={`truncate ${
                displayText ? "font-medium text-ink" : "text-ink-muted"
              }`}
            >
              {displayText || "Pilih tanggal lahir di kalender"}
            </span>
          </span>
          <span className="shrink-0 text-xs font-semibold text-primary">
            {open ? "Tutup" : "Kalender"}
          </span>
        </button>

        {displayText && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            aria-label="Hapus tanggal lahir"
            className="ml-2 grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Kalender tanggal lahir"
          className="absolute left-0 z-40 mt-2 w-full max-w-[332px] rounded-2xl border border-line bg-surface p-3.5 shadow-cloud"
        >
          {/* Navigasi Bulan & Tahun */}
          <div className="flex items-center justify-between gap-1.5 pb-3 border-b border-line">
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={isPrevDisabled}
              aria-label="Bulan sebelumnya"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <label htmlFor={`${id}-month`} className="sr-only">
                Pilih bulan lahir
              </label>
              <select
                id={`${id}-month`}
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="min-h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2 text-xs font-semibold text-ink focus-visible:border-primary"
              >
                {MONTHS_ID.map((monthName, idx) => (
                  <option key={monthName} value={idx}>
                    {monthName}
                  </option>
                ))}
              </select>

              <label htmlFor={`${id}-year`} className="sr-only">
                Pilih tahun lahir
              </label>
              <select
                id={`${id}-year`}
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="min-h-9 w-[76px] shrink-0 rounded-lg border border-line-strong bg-surface px-2 text-xs font-semibold text-ink tabular-nums focus-visible:border-primary"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              disabled={isNextDisabled}
              aria-label="Bulan berikutnya"
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:bg-canvas hover:text-ink disabled:opacity-40"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>

          {/* Nama Hari */}
          <div className="mt-2.5 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_ID.map((wd) => (
              <span
                key={wd}
                className="py-1 text-[11px] font-semibold text-ink-muted"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Grid Tanggal */}
          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarCells.map((cell, index) => {
              if (cell.day === null) {
                return <span key={`empty-${index}`} className="size-9" />;
              }
              const day = cell.day;
              const isSelected =
                parsedValue?.year === viewYear &&
                parsedValue?.month === viewMonth &&
                parsedValue?.day === day;
              const isToday =
                today.getFullYear() === viewYear &&
                today.getMonth() === viewMonth &&
                today.getDate() === day;

              return (
                <button
                  key={`${viewYear}-${viewMonth}-${day}`}
                  type="button"
                  disabled={cell.disabled}
                  onClick={() => handleSelectDay(day)}
                  aria-label={`${day} ${MONTHS_ID[viewMonth]} ${viewYear}`}
                  aria-pressed={isSelected}
                  className={`grid size-9 place-items-center rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    isSelected
                      ? "bg-primary text-white font-bold"
                      : isToday
                        ? "border border-primary/50 bg-primary-soft text-primary"
                        : "text-ink hover:bg-primary-soft/60 hover:text-primary"
                  } disabled:text-ink-muted/40 disabled:hover:bg-transparent`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
