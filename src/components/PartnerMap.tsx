"use client";

import { Component, useState, type ReactNode } from "react";
import Link from "next/link";
import { Map, MapMarker, MarkerContent } from "@/components/ui/map";
import { INDONESIA_LOCATIONS } from "@/lib/community-mentors";

export type MapPartner = {
  id: string;
  namaLengkap: string;
  domisili: string;
  universitas: string;
  modeSesi: string;
  skillsDitawarkan: string[];
  isVerifiedMentor: boolean;
  distanceKm?: number;
};

// Public city centres derived from national Indonesia locations so markers never reveal private GPS positions.
const cities = INDONESIA_LOCATIONS.map((loc) => ({
  name: loc.city,
  point: [loc.lng, loc.lat] as [number, number],
}));

class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p className="p-6 text-sm text-ink-secondary">
        Peta tidak dapat ditampilkan di perangkat ini. Pilih area kota di bawah untuk melihat partner terdekat.
      </p>
    ) : (
      this.props.children
    );
  }
}

export default function PartnerMap({ partners }: { partners: MapPartner[] }) {
  const [selected, setSelected] = useState("");
  const groups = cities
    .map((city) => ({
      ...city,
      members: partners.filter(
        (p) =>
          !p.id.startsWith("peer-") &&
          (p.domisili || "").toLowerCase().includes(city.name.toLowerCase()),
      ),
    }))
    .filter((group) => group.members.length > 0);

  const active = groups.find((group) => group.name === selected) ?? groups[0];
  if (!active) {
    return (
      <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-secondary">
        Belum ada area kota yang bisa dipetakan untuk hasil filter ini. Partner tetap tersedia di daftar.
      </p>
    );
  }

  const positions = groups.map((g) => g.point);

  return (
    <section
      aria-label="Peta area partner"
      className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <p className="text-xs sm:text-sm text-ink-secondary">
          Penanda menampilkan sebaran kota mentor untuk menjaga privasi lokasi. Pilih kota untuk melihat mentor terdekat.
        </p>
        <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
          {groups.length} Kota · {groups.reduce((acc, g) => acc + g.members.length, 0)} Mentor
        </span>
      </div>
      <MapBoundary>
        <div className="h-72 sm:h-80 bg-canvas">
          <Map
            key={groups.map((g) => g.name).join("-")}
            theme="light"
            styles={{ light: "https://tiles.openfreemap.org/styles/positron" }}
            center={[active.point[0], active.point[1]]}
            zoom={10}
            scrollZoom={false}
            bounds={
              groups.length > 1
                ? [
                    [
                      Math.min(...positions.map((p) => p[0])),
                      Math.min(...positions.map((p) => p[1])),
                    ],
                    [
                      Math.max(...positions.map((p) => p[0])),
                      Math.max(...positions.map((p) => p[1])),
                    ],
                  ]
                : undefined
            }
            fitBoundsOptions={{ padding: 50 }}
          >
            {groups.map((g) => (
              <MapMarker key={g.name} longitude={g.point[0]} latitude={g.point[1]}>
                <MarkerContent>
                  <button
                    type="button"
                    onClick={() => setSelected(g.name)}
                    aria-label={g.name + ", " + g.members.length + " mentor"}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm transition ${
                      active.name === g.name
                        ? "border-surface bg-primary text-white scale-105"
                        : "border-line-strong bg-surface text-ink hover:border-primary hover:text-primary"
                    }`}
                  >
                    {g.name} · {g.members.length}
                  </button>
                </MarkerContent>
              </MapMarker>
            ))}
          </Map>
        </div>
      </MapBoundary>
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              type="button"
              key={g.name}
              aria-pressed={active.name === g.name}
              onClick={() => setSelected(g.name)}
              className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink-secondary transition hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              {g.name} ({g.members.length})
            </button>
          ))}
        </div>
        <ul className="divide-y divide-line">
          {active.members.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <strong className="text-sm text-ink">{p.namaLengkap}</strong>
                  {typeof p.distanceKm === "number" && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary">
                      {p.distanceKm} km
                    </span>
                  )}
                  <span className="rounded-full bg-canvas border border-line px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                    {p.modeSesi}
                  </span>
                </div>
                <p className="text-xs text-ink-muted truncate">
                  {[p.universitas, ...p.skillsDitawarkan].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-bold text-ink-secondary transition hover:border-primary hover:bg-primary-tint hover:text-primary"
                  href={`/chat?partnerId=${encodeURIComponent(p.id)}&name=${encodeURIComponent(p.namaLengkap)}`}
                >
                  Chat
                </Link>
                <Link
                  className="rounded-lg bg-primary-soft px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition"
                  href={`/mentors/${encodeURIComponent(p.id)}`}
                >
                  Lihat profil
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
