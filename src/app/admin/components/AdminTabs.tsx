"use client";

import React from "react";
import {
  Activity,
  Award,
  CalendarDays,
  Layers,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { TabKey } from "./adminData";

type Props = {
  tab: TabKey;
  onChange: (tab: TabKey) => void;
  pendingCount: number;
  pendingCertificatesCount?: number;
};

const TABS: {
  key: TabKey;
  label: string;
  icon: typeof Activity;
}[] = [
  { key: "overview", label: "Ringkasan", icon: Activity },
  { key: "accounts", label: "Akun & Koin", icon: UserCheck },
  { key: "verification", label: "Verifikasi Mentor", icon: ShieldCheck },
  { key: "mentors", label: "Direktori Mentor", icon: Users },
  { key: "schedules", label: "Jadwal Mentor", icon: CalendarDays },
  { key: "skills", label: "Kelola Skill", icon: Layers },
  { key: "certificates", label: "Sertifikat", icon: Award },
];

export default function AdminTabs({
  tab,
  onChange,
  pendingCount,
  pendingCertificatesCount = 0,
}: Props) {
  return (
    <section
      data-jiro-section="admin-tabs"
      data-jiro-label="Admin Tabs"
      className="sticky top-14 z-30 border-b border-line bg-surface/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
        <div
          role="tablist"
          aria-label="Navigasi portal administrator"
          className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-canvas p-1 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            const badge =
              key === "verification"
                ? pendingCount
                : key === "certificates"
                  ? pendingCertificatesCount
                  : 0;

            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(key)}
                className={`group relative flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? "bg-primary text-white shadow-2xs"
                    : "text-ink-secondary hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon
                  className={`size-3.5 shrink-0 transition-colors ${
                    active ? "text-white" : "text-ink-muted group-hover:text-ink"
                  }`}
                  strokeWidth={2.2}
                />
                <span>{label}</span>
                {badge > 0 && (
                  <span
                    className={`inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-warning-soft text-warning-accent"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
