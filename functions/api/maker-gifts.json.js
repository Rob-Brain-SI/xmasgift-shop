/* GET /api/maker-gifts.json: approved maker listings (same shape as /api/gifts.json). */
import { publishedMakerGifts } from "../_lib/maker-applications.js";
export async function onRequestGet(context) {
  const items = await publishedMakerGifts(context.env);
  return new Response(JSON.stringify(items, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}
