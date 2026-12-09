"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import type { ComboboxOption } from "@/lib/academic-options";

interface SearchableComboboxProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  emptyHint?: string;
  inputClassName?: string;
}

export default function SearchableCombobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  required,
  disabled = false,
  emptyHint = "Tidak ditemukan di daftar — tetap bisa ketik manual.",
  inputClassName,
}: SearchableComboboxProps) {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-input`;
  const listboxId = `${inputId}-listbox`;

  const [open, setOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const trimmedValue = value.trim();

  const filteredOptions = useMemo(() => {
    const q = isTyping ? trimmedValue.toLowerCase() : "";
    if (!q) return options;
    return options.filter((opt) => {
      if (opt.value.toLowerCase().includes(q)) return true;
      if (opt.label && opt.label.toLowerCase().includes(q)) return true;
      if (opt.subtitle && opt.subtitle.toLowerCase().includes(q)) return true;
      if (opt.keywords?.some((kw) => kw.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [options, isTyping, trimmedValue]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedValue) return true;
    const lower = trimmedValue.toLowerCase();
    return options.some(
      (opt) =>
        opt.value.toLowerCase() === lower ||
        (opt.label ? opt.label.toLowerCase() === lower : false),
    );
  }, [options, trimmedValue]);

  const showCustomRow = Boolean(trimmedValue) && !hasExactMatch;
  const totalSelectableCount = filteredOptions.length + (showCustomRow ? 1 : 0);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setIsTyping(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [open]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, highlightedIndex]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setIsTyping(false);
      setHighlightedIndex(-1);
    }
  }, [disabled]);

  const selectValue = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    setIsTyping(false);
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    if (disabled) return;
    onChange("");
    setIsTyping(false);
    setOpen(true);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsTyping(false);
        setHighlightedIndex(-1);
        inputRef.current?.focus();
      } else {
        setIsTyping(false);
        setHighlightedIndex(-1);
      }
      return next;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setIsTyping(false);
        setHighlightedIndex(totalSelectableCount > 0 ? 0 : -1);
        return;
      }
      if (totalSelectableCount > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalSelectableCount);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setIsTyping(false);
        setHighlightedIndex(
          totalSelectableCount > 0 ? totalSelectableCount - 1 : -1,
        );
        return;
      }
      if (totalSelectableCount > 0) {
        setHighlightedIndex((prev) =>
          prev <= 0 ? totalSelectableCount - 1 : prev - 1,
        );
      }
      return;
    }

    if (e.key === "Enter" && open) {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        selectValue(filteredOptions[highlightedIndex].value);
      } else if (
        showCustomRow &&
        highlightedIndex === filteredOptions.length
      ) {
        selectValue(trimmedValue);
      } else {
        setOpen(false);
        setIsTyping(false);
        setHighlightedIndex(-1);
      }
      return;
    }

    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setIsTyping(false);
      setHighlightedIndex(-1);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = e.relatedTarget as Node | null;
    if (!nextFocused || !containerRef.current?.contains(nextFocused)) {
      setOpen(false);
      setIsTyping(false);
      setHighlightedIndex(-1);
    }
  };

  const defaultInputClass =
    "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-accent/20 disabled:cursor-not-allowed disabled:bg-surface/60 disabled:text-ink-secondary";

  const paddingRightClass = !disabled && value ? "pr-16" : !disabled ? "pr-10" : "";

  return (
    <div
      ref={containerRef}
      onBlur={handleBlur}
      className="relative w-full"
    >
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open && !disabled}
          aria-autocomplete="list"
          aria-controls={listboxId}
          autoComplete="off"
          value={value}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              setIsTyping(false);
            }
          }}
          onClick={() => {
            if (!disabled && !open) {
              setOpen(true);
              setIsTyping(false);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (!disabled) {
              setIsTyping(true);
              setOpen(true);
              setHighlightedIndex(0);
            }
          }}
          onKeyDown={handleKeyDown}
          className={`${inputClassName ?? defaultInputClass} ${paddingRightClass}`}
        />

        {!disabled && (
          <div className="absolute right-2 flex items-center gap-0.5">
            {value && (
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleClear}
                aria-label="Hapus pilihan"
                className="grid size-7 place-items-center rounded-lg text-ink-muted transition hover:bg-canvas hover:text-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleToggle}
              aria-label="Buka daftar pilihan"
              className="grid size-7 place-items-center rounded-lg text-ink-muted transition hover:bg-canvas hover:text-ink"
            >
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform ${open ? "rotate-180 text-primary" : ""}`}
              />
            </button>
          </div>
        )}
      </div>

      {open && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-cloud"
        >
          {filteredOptions.map((opt, idx) => {
            const displayLabel = opt.label ?? opt.value;
            const isSelected =
              trimmedValue.toLowerCase() === opt.value.toLowerCase() ||
              (opt.label
                ? trimmedValue.toLowerCase() === opt.label.toLowerCase()
                : false);
            const isHighlighted = highlightedIndex === idx;

            return (
              <button
                key={opt.value}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectValue(opt.value)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? "bg-primary-soft font-bold text-primary"
                    : isHighlighted
                      ? "bg-canvas text-ink"
                      : "text-ink-secondary hover:bg-canvas hover:text-ink"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{displayLabel}</span>
                  {opt.subtitle && (
                    <span className="block truncate text-[11px] font-normal text-ink-muted">
                      {opt.subtitle}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary"
                  />
                )}
              </button>
            );
          })}

          {filteredOptions.length === 0 && (
            <p className="px-3 py-2 text-xs text-ink-muted">{emptyHint}</p>
          )}

          {showCustomRow && (
            <button
              ref={(el) => {
                optionRefs.current[filteredOptions.length] = el;
              }}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHighlightedIndex(filteredOptions.length)}
              onClick={() => selectValue(trimmedValue)}
              className={`mt-1 flex w-full items-center justify-between gap-2 rounded-xl border-t border-line px-3 py-2 text-left text-xs transition ${
                highlightedIndex === filteredOptions.length
                  ? "bg-primary-soft/60 text-ink"
                  : "text-ink hover:bg-canvas"
              }`}
            >
              <span className="truncate font-semibold">
                Gunakan &ldquo;{trimmedValue}&rdquo;
              </span>
              <span className="shrink-0 rounded-full border border-line bg-canvas px-2 py-0.5 text-[10px] font-bold text-ink-secondary">
                Input manual
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
