export async function recordSource(env, { day, src, landing, kind }) {
  if (!env || !env.STATS_DB) return;
  if (!src || !kind || !day) return;
  const land = String(landing || "/").slice(0, 200) || "/";
  await env.STATS_DB.prepare(
    `INSERT INTO sources (day, src, landing, kind, count)
     VALUES (?, ?, ?, ?, 1)
     ON CONFLICT(day, src, landing, kind) DO UPDATE SET count = count + 1`
  )
    .bind(day, src, land, kind)
    .run();
}
