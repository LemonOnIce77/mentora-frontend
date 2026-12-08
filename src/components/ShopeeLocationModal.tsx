"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronRight,
  Globe2,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from "lucide-react";
import {
  INDONESIA_LOCATIONS,
  type IndonesiaCityOption,
} from "@/lib/community-mentors";

export interface SelectedLocationPayload {
  city: string;
  province: string;
  area?: string;
  label: string;
  latitude: number;
  longitude: number;
  source: "manual" | "gps";
}

interface ShopeeLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (loc: SelectedLocationPayload) => void;
  onResetAll?: () => void;
  mode?: "destination" | "profile";
  currentLabel?: string;
}

const POPULAR_CITIES = [
  "Bandung",
  "Malang",
  "Surabaya",
  "Depok",
  "Jakarta",
  "Yogyakarta",
  "Semarang",
  "Surakarta",
];

export default function ShopeeLocationModal({
  isOpen,
  onClose,
  onSelect,
  onResetAll,
  mode = "destination",
  currentLabel = "",
}: ShopeeLocationModalProps) {
  const [step, setStep] = useState<"province" | "city" | "area">("province");
  const [selectedProvince, setSelectedProvince] = useState<string>("");
  const [selectedCityObj, setSelectedCityObj] =
    useState<IndonesiaCityOption | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState("");

  const provinces = useMemo(() => {
    return Array.from(new Set(INDONESIA_LOCATIONS.map((l) => l.province))).sort();
  }, []);

  const citiesInProvince = useMemo(() => {
    if (!selectedProvince) return INDONESIA_LOCATIONS;
    return INDONESIA_LOCATIONS.filter((l) => l.province === selectedProvince);
  }, [selectedProvince]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SelectedLocationPayload[] = [];
    for (const loc of INDONESIA_LOCATIONS) {
      if (
        loc.city.toLowerCase().includes(q) ||
        loc.province.toLowerCase().includes(q)
      ) {
        results.push({
          city: loc.city,
          province: loc.province,
          label: `${loc.city}, ${loc.province}`,
          latitude: loc.lat,
          longitude: loc.lng,
          source: "manual",
        });
      }
      for (const area of loc.areas) {
        if (area.name.toLowerCase().includes(q)) {
          results.push({
            city: loc.city,
            province: loc.province,
            area: area.name,
            label: `${area.name}, ${loc.city}`,
            latitude: area.lat,
            longitude: area.lng,
            source: "manual",
          });
        }
      }
    }
    return results.slice(0, 30);
  }, [searchQuery]);

  if (!isOpen) return null;

  const resetPickerState = () => {
    setStep("province");
    setSelectedProvince("");
    setSelectedCityObj(null);
    setSearchQuery("");
    setGpsError("");
  };

  const handleClose = () => {
    resetPickerState();
    onClose();
  };

  const handleConfirm = (payload: SelectedLocationPayload) => {
    onSelect(payload);
    resetPickerState();
    onClose();
  };

  const handleQuickCity = (cityName: string) => {
    const found = INDONESIA_LOCATIONS.find(
      (l) => l.city.toLowerCase() === cityName.toLowerCase(),
    );
    if (!found) return;
    handleConfirm({
      city: found.city,
      province: found.province,
      label: `${found.city}, ${found.province}`,
      latitude: found.lat,
      longitude: found.lng,
      source: "manual",
    });
  };

  const handleDetectGps = () => {
    setGpsError("");
    if (!("geolocation" in navigator)) {
      setGpsError("Browser kamu tidak mendukung deteksi lokasi GPS.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        let city = "Lokasi GPS";
        let province = "Indonesia";
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
          );
          if (res.ok) {
            const data = await res.json();
            city =
              data.address?.city ||
              data.address?.town ||
              data.address?.county ||
              data.address?.village ||
              city;
            province = data.address?.state || province;
          }
        } catch {
          // Koordinat tetap dipakai
        }
        setLocatingGps(false);
        handleConfirm({
          city: city.replace(/^Kota\s+/i, "").replace(/^Kabupaten\s+/i, ""),
          province,
          label: `${city}, ${province}`,
          latitude: lat,
          longitude: lng,
          source: "gps",
        });
      },
      () => {
        setLocatingGps(false);
        setGpsError(
          "Izin GPS tidak diberikan. Silakan pilih provinsi dan kota tujuan secara manual di bawah.",
        );
      },
      { enableHighAccuracy: true, timeout: 9000 },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shopee-location-title"
    >
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2
              id="shopee-location-title"
              className="text-base font-extrabold text-ink sm:text-lg"
            >
              {mode === "destination"
                ? "Pilih Lokasi Pencarian / Kota Tujuan"
                : "Pilih Wilayah Domisili"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {mode === "destination"
                ? "Mau belajar tatap muka di kota tujuan (mis. sedang menuju Malang)? Pilih kota tujuanmu untuk cek mentor terdekat."
                : "Pilih Provinsi, Kota/Kabupaten, dan Area kampus agar rekomendasi partner lebih akurat."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup pemilih lokasi"
            className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted transition hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Search + GPS Bar */}
        <div className="space-y-3 border-b border-line bg-canvas px-5 py-3.5 sm:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kota, provinsi, atau area kampus (mis. Malang, UB, Dago)..."
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary-accent/20 sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={locatingGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary-tint/70 px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary-soft/70 disabled:opacity-60"
            >
              {locatingGps ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LocateFixed className="size-3.5" />
              )}
              <span>
                {locatingGps ? "Mendeteksi GPS..." : "Gunakan Lokasi GPS Saat Ini"}
              </span>
            </button>

            {mode === "destination" && onResetAll && (
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  handleClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:border-primary hover:text-primary"
              >
                <Globe2 className="size-3.5" />
                <span>Tampilkan Semua Kota</span>
              </button>
            )}
          </div>

          {gpsError && (
            <p className="text-[11px] font-semibold text-danger">{gpsError}</p>
          )}
          {currentLabel && (
            <p className="text-[11px] text-ink-muted">
              Lokasi aktif saat ini:{" "}
              <strong className="text-ink">{currentLabel}</strong>
            </p>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Quick search results */}
          {searchQuery.trim() ? (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Hasil Pencarian Lokasi
              </p>
              {searchMatches.length > 0 ? (
                <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
                  {searchMatches.map((match, idx) => (
                    <button
                      key={`${match.label}-${idx}`}
                      type="button"
                      onClick={() => handleConfirm(match)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-canvas"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MapPin className="size-4 shrink-0 text-primary" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">
                            {match.area || match.city}
                          </p>
                          <p className="truncate text-[11px] text-ink-muted">
                            {match.city}, {match.province}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-bold text-primary">
                        Pilih
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-ink-muted">
                  Wilayah &quot;{searchQuery}&quot; belum ada di daftar cepat. Coba cari nama kota besar seperti Malang, Bandung, Surabaya, atau Yogyakarta.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Popular Campus Cities (Shopee-style quick pills) */}
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Kota Kampus Populer (Pilih Cepat)
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((city) => {
                    const isActive = currentLabel
                      .toLowerCase()
                      .includes(city.toLowerCase());
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => handleQuickCity(city)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          isActive
                            ? "border-primary bg-primary text-white"
                            : "border-line bg-canvas text-ink-secondary hover:border-primary hover:text-primary"
                        }`}
                      >
                        <MapPin className="size-3" />
                        <span>{city}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shopee-style Cascading Tabs: Provinsi > Kota > Area */}
              <div>
                <div className="mb-3 flex items-center gap-1 border-b border-line text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("province");
                      setSelectedCityObj(null);
                    }}
                    className={`border-b-2 px-3 py-2 transition ${
                      step === "province"
                        ? "border-primary text-primary"
                        : "border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    {selectedProvince || "1. Provinsi"}
                  </button>
                  <ChevronRight className="size-3.5 text-ink-muted" />
                  <button
                    type="button"
                    disabled={!selectedProvince}
                    onClick={() => setStep("city")}
                    className={`border-b-2 px-3 py-2 transition disabled:opacity-40 ${
                      step === "city"
                        ? "border-primary text-primary"
                        : "border-transparent text-ink-muted hover:text-ink"
                    }`}
                  >
                    {selectedCityObj?.city || "2. Kota / Kab"}
                  </button>
                  <ChevronRight className="size-3.5 text-ink-muted" />
                  <span
                    className={`border-b-2 px-3 py-2 ${
                      step === "area"
                        ? "border-primary text-primary"
                        : "border-transparent text-ink-muted"
                    }`}
                  >
                    3. Area / Kecamatan
                  </span>
                </div>

                {/* Step 1: Provinsi */}
                {step === "province" && (
                  <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
                    {provinces.map((prov) => (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => {
                          setSelectedProvince(prov);
                          setSelectedCityObj(null);
                          setStep("city");
                        }}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-ink transition hover:bg-canvas"
                      >
                        <span>{prov}</span>
                        <ChevronRight className="size-4 text-ink-muted" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Step 2: Kota / Kabupaten */}
                {step === "city" && (
                  <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
                    {citiesInProvince.map((cityObj) => (
                      <div
                        key={cityObj.city}
                        className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-canvas"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCityObj(cityObj);
                            setStep("area");
                          }}
                          className="flex flex-1 items-center justify-between text-left text-xs font-semibold text-ink"
                        >
                          <span>{cityObj.city}</span>
                          <span className="text-[11px] font-medium text-ink-muted">
                            {cityObj.areas.length} area kampus
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleConfirm({
                              city: cityObj.city,
                              province: cityObj.province,
                              label: `${cityObj.city}, ${cityObj.province}`,
                              latitude: cityObj.lat,
                              longitude: cityObj.lng,
                              source: "manual",
                            })
                          }
                          className="rounded-lg border border-primary-border bg-primary-tint px-2.5 py-1 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-white"
                        >
                          Pilih Wilayah
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Step 3: Area / Kecamatan */}
                {step === "area" && selectedCityObj && (
                  <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
                    <button
                      type="button"
                      onClick={() =>
                        handleConfirm({
                          city: selectedCityObj.city,
                          province: selectedCityObj.province,
                          label: `${selectedCityObj.city}, ${selectedCityObj.province}`,
                          latitude: selectedCityObj.lat,
                          longitude: selectedCityObj.lng,
                          source: "manual",
                        })
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-primary transition hover:bg-canvas"
                    >
                      <span>Seluruh Wilayah {selectedCityObj.city}</span>
                      <span>Gunakan</span>
                    </button>
                    {selectedCityObj.areas.map((area) => (
                      <button
                        key={area.name}
                        type="button"
                        onClick={() =>
                          handleConfirm({
                            city: selectedCityObj.city,
                            province: selectedCityObj.province,
                            area: area.name,
                            label: `${area.name}, ${selectedCityObj.city}`,
                            latitude: area.lat,
                            longitude: area.lng,
                            source: "manual",
                          })
                        }
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-ink transition hover:bg-canvas"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="size-3.5 text-ink-muted" />
                          <span>{area.name}</span>
                        </span>
                        <span className="text-[11px] font-bold text-primary">
                          Pilih
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
