import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const data = (file) => JSON.parse(readFileSync(new URL(`../src/data/${file}.json`, import.meta.url)));
const restaurants = data("restaurants");
const legacy = data("legacy-ranks");
const agencies = Object.entries(data("agency-stats"));
const totals = new Map(restaurants.map(r => [r.id, { count: 0, amount: 0, departments: 0 }]));
assert.equal(totals.size, restaurants.length);
for (const [department, rows] of agencies) {
  assert.equal(new Set(rows.map(row => row[0])).size, rows.length);
  for (const [id, visits, amount] of rows) {
    const total = totals.get(id);
    total.count += visits;
    total.amount += amount;
    if (!department.endsWith("부서 미상")) total.departments++;
  }
}
for (const [i, r] of restaurants.entries()) {
  assert.equal(r.rank, i + 1);
  const total = totals.get(r.id);
  assert.equal(r.deptCount, total.departments);
  assert.equal(r.visits, total.count);
  assert.equal(r.totalAmount, total.amount);
  if (r.address?.startsWith("서울 ")) assert.equal(r.region, r.address.split(" ")[1]);
}
console.log(restaurants.length, "restaurants", agencies.length, "agencies", "totals verified");

if (process.argv.includes("--http")) {
  const origin = "http://127.0.0.1:3462";
  const get = async (path, status = 200) => {
    const res = await fetch(origin + path, { redirect: "manual" });
    assert.equal(res.status, status, path);
    return res;
  };
  const html = await (await get("/")).text();
  console.log("home", Buffer.byteLength(html), "bytes", gzipSync(html).length, "gzip");
  assert.equal(html.match(/href="\/restaurant\/r-/g)?.length, 40);
  assert.ok(!html.includes("photos%2F") && html.includes("식당 더보기"));
  const oldRank = legacy.findIndex((id, i) => totals.has(id) && restaurants[i]?.id !== id) + 1 || 1;
  const id = legacy[oldRank - 1];
  const path = "/restaurant/r-" + id;
  const old = await get("/restaurant/" + oldRank, 308);
  assert.equal(new URL(old.headers.get("location"), origin).pathname, path);
  const detail = await (await get(path)).text();
  assert.ok(detail.includes(restaurants.find(r => r.id === id).name));
  assert.ok(detail.includes('rel="canonical" href="https://gongsulrang.vercel.app' + path + '"'));
  await get("/restaurant/r-invalid-id", 404);
  const sitemap = await (await get("/sitemap.xml")).text();
  assert.equal(sitemap.match(/\/restaurant\/r-/g)?.length, restaurants.length);
  const [agency, rows] = agencies.find(([, list]) => list.length > 3);
  const page = await (await get("/agency/" + encodeURIComponent(agency))).text();
  assert.ok(page.includes(rows.reduce((n,row) => n + row[1], 0).toLocaleString("ko-KR")));
  for (const route of ["/region/중구", "/trending", "/trending/강남구", "/map", "/agency"]) {
    const body = await (await get(route)).text();
    assert.ok(!/href="\/restaurant\/\d/.test(body));
  }
  console.log("links, canonical, redirects, 404, agency, sitemap verified");
}
