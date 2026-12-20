/** 숫자만 있는 경로는 전환 전 순위 링크로 예약한다. */
export function restaurantPath(id: string) {
  return `/restaurant/r-${encodeURIComponent(id)}`;
}
