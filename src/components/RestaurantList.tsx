"use client";

import { useMemo, useState } from "react";
import RestaurantCard from "@/components/RestaurantCard";
import type { Restaurant } from "@/types/restaurant";
import { haversineMeters } from "@/lib/distance";
import { useGeolocation } from "@/hooks/useGeolocation";

type Props = {
  restaurants: Restaurant[];
};

const PAGE_SIZE = 30;
const ALL = "전체";

type SortKey = "visits" | "totalAmount" | "avgAmount" | "deptCount" | "nearby";

const SORT_OPTIONS: { key: Exclude<SortKey, "nearby">; label: string }[] = [
  { key: "visits", label: "이용횟수" },
  { key: "totalAmount", label: "총금액" },
  { key: "avgAmount", label: "평균금액" },
  { key: "deptCount", label: "부서수" },
];

export default function RestaurantList({ restaurants }: Props) {
  const regions = useMemo(() => {
    const set = new Set(restaurants.map((r) => r.region));
    return [ALL, ...Array.from(set)];
  }, [restaurants]);

  const [limit, setLimit] = useState(PAGE_SIZE);
  const [query, setQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>(ALL);
  const [sortKey, setSortKey] = useState<SortKey>("visits");
  const { state: geoState, request: requestGeo } = useGeolocation();

  const userCoord = geoState.status === "success" ? geoState.coord : null;

  const distances = useMemo(() => {
    if (!userCoord) return null;
    const map = new Map<number, number>();
    for (const r of restaurants) {
      if (r.lat === undefined || r.lng === undefined) continue;
      map.set(r.rank, haversineMeters(userCoord, { lat: r.lat, lng: r.lng }));
    }
    return map;
  }, [restaurants, userCoord]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = restaurants.filter((r) => {
      if (selectedRegion !== ALL && r.region !== selectedRegion) return false;
      if (q) {
        const names = [r.name, r.ledgerName, ...(r.aliases ?? [])];
        if (!names.some((name) => name?.toLowerCase().includes(q))) return false;
      }
      if (sortKey === "nearby" && !distances?.has(r.rank)) return false;
      return true;
    });

    if (sortKey === "nearby" && distances) {
      return [...filtered].sort(
        (a, b) => (distances.get(a.rank) ?? Infinity) - (distances.get(b.rank) ?? Infinity),
      );
    }
    const key = sortKey as Exclude<SortKey, "nearby">;
    return [...filtered].sort((a, b) => b[key] - a[key]);
  }, [restaurants, selectedRegion, sortKey, query, distances]);

  const maxVisits = useMemo(() => {
    if (items.length === 0) return 1;
    return Math.max(...items.map((r) => r.visits));
  }, [items]);

  const isFiltering = query.trim() !== "" || selectedRegion !== ALL;

  const handleNearbyClick = () => {
    setLimit(PAGE_SIZE);
    if (userCoord) {
      setSortKey("nearby");
      return;
    }
    requestGeo();
    setSortKey("nearby");
  };

  return (
    <>
      <div className="mb-6">
        <div className="relative">
          <span
            aria-hidden
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute"
          >
            🔍
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
            placeholder="식당명 또는 장부상 상호 검색" aria-label="식당명 또는 장부상 상호 검색"
            className="w-full rounded-full border border-line bg-elev py-3 pl-11 pr-4 text-sm text-ink placeholder:text-mute focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        {regions.map((region) => {
          const active = region === selectedRegion;
          return (
            <button
              key={region}
              type="button"
              onClick={() => { setSelectedRegion(region); setLimit(PAGE_SIZE); }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition border ${
                active
                  ? "bg-accent text-[#1a0f08] border-accent"
                  : "bg-elev text-mute border-line2 hover:text-ink hover:border-accent"
              }`}
            >
              {region}
            </button>
          );
        })}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-mute">정렬:</span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={handleNearbyClick}
            disabled={geoState.status === "loading"}
            className={`rounded-full px-3 py-1 text-xs font-medium transition border ${
              sortKey === "nearby"
                ? "bg-accent2 text-[#14210a] border-accent2"
                : "bg-transparent text-mute border-line2 hover:text-ink hover:border-accent"
            } disabled:opacity-60`}
          >
            📍 내 근처
            {geoState.status === "loading" && " ..."}
          </button>
          {SORT_OPTIONS.map(({ key, label }) => {
            const active = key === sortKey;
            return (
              <button
                key={key}
                type="button"
                onClick={() => { setSortKey(key); setLimit(PAGE_SIZE); }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition border ${
                  active
                    ? "bg-accent2 text-[#14210a] border-accent2"
                    : "bg-transparent text-mute border-line2 hover:text-ink hover:border-accent"
                }`}
              >
                {label} ↓
              </button>
            );
          })}
        </div>
      </div>

      {sortKey === "nearby" && geoState.status === "error" && (
        <p className="mb-4 rounded-xl border border-amber-700/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {geoState.message}
        </p>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line2 py-16 text-center text-sm text-mute">
          {sortKey === "nearby" && geoState.status !== "success"
            ? "위치를 가져온 뒤 근처 맛집이 표시됩니다."
            : isFiltering
              ? "검색 조건에 맞는 맛집이 없습니다."
              : "표시할 데이터가 없습니다."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, limit).map((r) => (
            <RestaurantCard
              key={r.rank}
              restaurant={r}
              distanceMeters={distances?.get(r.rank)}
              maxVisits={maxVisits}
            />
          ))}
        </div>
      )}
      {items.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE_SIZE)}
          className="mx-auto mt-8 block rounded-full border border-line2 bg-elev px-6 py-3 text-sm text-ink hover:border-accent">
          식당 더보기 · {limit.toLocaleString()} / {items.length.toLocaleString()}곳
        </button>
      )}
    </>
  );
}
