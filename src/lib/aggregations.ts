import type { Restaurant } from "@/types/restaurant";
import agencyStats from "@/data/agency-stats.json";
import { restaurants, restaurantsById } from "@/data/restaurants";

export type RegionSummary = {
  region: string;
  restaurantCount: number;
  totalVisits: number;
  totalAmount: number;
  topRestaurant: Restaurant;
};

export type AgencySummary = {
  agency: string;
  restaurantCount: number;
  totalVisits: number;
  totalAmount: number;
  topRestaurant: Restaurant;
};

export function getRegionSummaries(): RegionSummary[] {
  const groups = new Map<string, Restaurant[]>();
  for (const r of restaurants) {
    const key = r.region || "기타";
    const arr = groups.get(key) ?? [];
    arr.push(r);
    groups.set(key, arr);
  }
  const out: RegionSummary[] = [];
  for (const [region, list] of groups) {
    list.sort((a, b) => b.visits - a.visits);
    out.push({
      region,
      restaurantCount: list.length,
      totalVisits: list.reduce((s, r) => s + r.visits, 0),
      totalAmount: list.reduce((s, r) => s + r.totalAmount, 0),
      topRestaurant: list[0],
    });
  }
  out.sort((a, b) => b.totalVisits - a.totalVisits);
  return out;
}

export function getRestaurantsByRegion(region: string): Restaurant[] {
  return restaurants
    .filter((r) => r.region === region)
    .sort((a, b) => b.visits - a.visits);
}

// scripts/17의 [식당 id, 해당 부서 결제 건수, 해당 부서 결제액].
type AgencyRow = [string, number, number];
const byAgency = new Map(Object.entries(agencyStats) as [string, AgencyRow[]][]);
export const agencyCount = [...byAgency.keys()].filter((name) => !name.endsWith("부서 미상")).length;

export function getAgencySummaries(): AgencySummary[] {
  return Array.from(byAgency, ([agency, rows]) => {
    let totalVisits = 0;
    let totalAmount = 0;
    let best = rows[0];
    for (const row of rows) {
      totalVisits += row[1];
      totalAmount += row[2];
      if (row[1] > best[1]) best = row;
    }
    return {
      agency, restaurantCount: rows.length, totalVisits, totalAmount,
      topRestaurant: restaurantsById.get(best[0])!,
    };
  }).sort((a, b) => b.totalVisits - a.totalVisits);
}

export function getRestaurantsByAgency(agency: string): Restaurant[] {
  return (byAgency.get(agency) ?? [])
    .map(([id, visits, totalAmount]) => ({
      ...restaurantsById.get(id)!,
      visits, totalAmount, avgAmount: Math.round(totalAmount / visits),
    }))
    .sort((a, b) => b.visits - a.visits);
}

export function slugifyAgency(agency: string): string {
  return encodeURIComponent(agency);
}

export function unslugifyAgency(slug: string): string {
  return decodeURIComponent(slug);
}
