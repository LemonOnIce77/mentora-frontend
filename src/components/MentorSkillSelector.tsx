"use client";

import React, { useMemo, useState } from "react";
import { Check, Plus, Sparkles, X } from "lucide-react";

export const DEFAULT_REGISTERED_SKILLS = [
  "UI/UX Design",
  "Figma",
  "Programming",
  "Web Development",
  "Data Analysis",
  "Machine Learning",
  "Graphic Design",
  "Public Speaking",
  "English",
  "Marketing",
  "Design Thinking",
  "Business Management",
];

interface MentorSkillSelectorProps {
  selectedSkills: string[];
  ownedSkills: string[];
  registeredSkills?: string[];
  onChange: (next: string[]) => void;
}

export default function MentorSkillSelector({
  selectedSkills,
  ownedSkills,
  registeredSkills = DEFAULT_REGISTERED_SKILLS,
  onChange,
}: MentorSkillSelectorProps) {
  const [dropdownValue, setDropdownValue] = useState("");
  const [customSkill, setCustomSkill] = useState("");

  const allMasterSkills = useMemo(() => {
    const merged = new Set<string>([
      ...DEFAULT_REGISTERED_SKILLS,
      ...registeredSkills,
      ...ownedSkills,
    ]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [registeredSkills, ownedSkills]);

  const unselectedOwned = useMemo(
    () =>
      ownedSkills.filter(
        (s) => !selectedSkills.some((sel) => sel.toLowerCase() === s.toLowerCase()),
      ),
    [ownedSkills, selectedSkills],
  );

  const unselectedOther = useMemo(
    () =>
      allMasterSkills.filter(
        (s) =>
          !ownedSkills.some((o) => o.toLowerCase() === s.toLowerCase()) &&
          !selectedSkills.some((sel) => sel.toLowerCase() === s.toLowerCase()),
      ),
    [allMasterSkills, ownedSkills, selectedSkills],
  );

  const addSkill = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    onChange([...selectedSkills, clean]);
  };

  const removeSkill = (skill: string) => {
    onChange(selectedSkills.filter((s) => s !== skill));
  };

  const syncAllOwned = () => {
    const next = Array.from(new Set([...selectedSkills, ...ownedSkills]));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {/* Selected chips */}
      <div className="min-h-[60px] rounded-2xl border border-line bg-canvas p-3">
        {selectedSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {selectedSkills.map((skill) => {
              const isOwned = ownedSkills.some(
                (o) => o.toLowerCase() === skill.toLowerCase(),
              );
              return (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-surface px-3 py-1.5 text-xs font-bold text-ink shadow-2xs"
                >
                  <Check className="size-3.5 text-primary" />
                  <span>{skill}</span>
                  {isOwned && (
                    <span className="rounded bg-primary-tint px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      Dimiliki
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    aria-label={`Hapus ${skill}`}
                    className="ml-0.5 rounded-full p-0.5 text-ink-muted transition hover:bg-danger-tint hover:text-danger"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="py-2 text-xs italic text-ink-muted">
            Belum ada keahlian dipilih. Pilih dari daftar dropdown di bawah atau sinkronkan dari skill profilmu.
          </p>
        )}
      </div>

      {/* Sync info from user profile */}
      {ownedSkills.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-soft bg-primary-tint/50 px-3 py-2 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5 shrink-0 text-primary" />
            <span>
              Tersedia <strong>{ownedSkills.length}</strong> skill yang sudah kamu miliki di profil (
              {ownedSkills.join(", ")}).
            </span>
          </span>
          {unselectedOwned.length > 0 && (
            <button
              type="button"
              onClick={syncAllOwned}
              className="font-bold text-primary hover:underline"
            >
              + Pilih Semua Skill Dimiliki
            </button>
          )}
        </div>
      )}

      {/* Dropdown selector from registered skills */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select
          aria-label="Pilih keahlian dari daftar terdaftar"
          value={dropdownValue}
          onChange={(e) => {
            const val = e.target.value;
            if (val) {
              addSkill(val);
              setDropdownValue("");
            }
          }}
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
        >
          <option value="">+ Pilih dari daftar skill terdaftar...</option>
          {unselectedOwned.length > 0 && (
            <optgroup label="Skill yang Sudah Kamu Miliki">
              {unselectedOwned.map((sk) => (
                <option key={`owned-${sk}`} value={sk}>
                  ★ {sk} (Sudah Dimiliki)
                </option>
              ))}
            </optgroup>
          )}
          {unselectedOther.length > 0 && (
            <optgroup label="Skill Terdaftar di Mentora">
              {unselectedOther.map((sk) => (
                <option key={`master-${sk}`} value={sk}>
                  {sk}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        {/* Optional custom skill input */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            placeholder="Atau tambah keahlian spesifik lain..."
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill(customSkill);
                setCustomSkill("");
              }
            }}
            className="flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20"
          />
          <button
            type="button"
            onClick={() => {
              addSkill(customSkill);
              setCustomSkill("");
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-canvas px-3 py-2.5 text-xs font-bold text-ink-secondary transition hover:border-primary hover:text-primary"
          >
            <Plus className="size-3.5" />
            <span>Tambah</span>
          </button>
        </div>
      </div>
    </div>
  );
}
