import type { Restaurant } from "@/types/restaurant";
import generated from "./restaurants.json";

export const restaurants: Restaurant[] = generated as Restaurant[];

export const restaurantsById = new Map(restaurants.map((r) => [r.id, r]));

// 검색·거리 계산에는 상세 페이지용 사진 참조, 영업시간, 지도 URL 등이 필요 없다.
export const listings: Restaurant[] = restaurants.map((r) => ({
  id: r.id,
  rank: r.rank,
  name: r.name,
  ledgerName: r.ledgerName,
  aliases: r.aliases,
  region: r.region,
  guDong: r.guDong,
  visits: r.visits,
  totalAmount: r.totalAmount,
  avgAmount: r.avgAmount,
  deptCount: r.deptCount,
  lat: r.lat,
  lng: r.lng,
  rating: r.rating,
  hasPhoto: Boolean(r.photos?.[0]),
}));
