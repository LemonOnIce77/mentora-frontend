"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";

interface SkillFilterSelectProps {
  id?: string;
  skills: string[];
  value: string;
  onChange: (skill: string) => void;
}

export default function SkillFilterSelect({
  id = "skill-filter-select",
  skills,
  value,
  onChange,
}: SkillFilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const filteredSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter((s) => s.toLowerCase().includes(q));
  }, [skills, query]);

  useEffect(() => {
    if (!open) return;

    const onMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full md:w-auto md:shrink-0">
      <div className="flex items-center gap-1.5">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen((prev) => !prev)}
          className={`inline-flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm md:w-auto md:min-w-[240px] ${
            value
              ? "border-primary bg-primary-soft text-primary"
              : open
                ? "border-primary bg-surface text-ink ring-2 ring-primary-accent/20"
                : "border-line bg-canvas text-ink-secondary hover:border-primary/50 hover:text-ink"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <SlidersHorizontal
              aria-hidden="true"
              className={`size-4 shrink-0 ${value ? "text-primary" : "text-ink-muted"}`}
            />
            <span className="truncate">
              {value ? `Keahlian: ${value}` : `Semua Keahlian (${skills.length})`}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 shrink-0 transition-transform ${
              open ? "rotate-180" : ""
            } ${value ? "text-primary" : "text-ink-muted"}`}
          />
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Hapus filter keahlian"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-muted transition-colors hover:border-primary/40 hover:text-primary"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Pilih filter keahlian"
          className="absolute left-0 z-40 mt-2 w-full rounded-2xl border border-line bg-surface p-2.5 shadow-cloud md:left-auto md:right-0 md:w-80"
        >
          <div className="relative pb-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-3 size-4 text-ink-muted"
            />
            <label htmlFor={`${id}-search`} className="sr-only">
              Cari keahlian
            </label>
            <input
              id={`${id}-search`}
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Cari dari ${skills.length} keahlian...`}
              className="min-h-9 w-full rounded-xl border border-line bg-canvas py-1.5 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus-visible:border-primary focus-visible:bg-surface"
            />
          </div>

          <ul className="max-h-60 overflow-y-auto divide-y divide-line/50">
            <li>
              <button
                type="button"
                onClick={() => handleSelect("")}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  value === ""
                    ? "bg-primary-soft text-primary"
                    : "text-ink-secondary hover:bg-canvas hover:text-ink"
                }`}
              >
                <span>Semua keahlian ({skills.length})</span>
                {value === "" && (
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                )}
              </button>
            </li>

            {filteredSkills.length > 0 ? (
              filteredSkills.map((skillName) => {
                const selected = value === skillName;
                return (
                  <li key={skillName}>
                    <button
                      type="button"
                      onClick={() => handleSelect(selected ? "" : skillName)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                        selected
                          ? "bg-primary-soft font-bold text-primary"
                          : "text-ink-secondary hover:bg-canvas hover:text-ink"
                      }`}
                    >
                      <span className="truncate">{skillName}</span>
                      {selected && (
                        <Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                      )}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-5 text-center text-xs text-ink-muted">
                Keahlian &ldquo;{query}&rdquo; tidak ditemukan.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
