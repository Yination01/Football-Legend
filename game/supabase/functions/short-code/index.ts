// Authenticated short-code lookup. The six digits never authorize a cloud backup on their own.
import { createClient } from "jsr:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS", "Cache-Control":"no-store" };
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers:{...cors, "content-type":"application/json"} });
function randomCode() {
  // Rejection sampling avoids modulo bias over the million possible values.
  const max = Math.floor(0x100000000 / 1000000) * 1000000, b = new Uint32Array(1);
  do { crypto.getRandomValues(b); } while (b[0] >= max);
  return String(b[0] % 1000000).padStart(6,"0");
}
async function readSmallBody(req) {
  if (Number(req.headers.get("content-length") || 0) > 8192 || !req.body) return null;
  const reader = req.body.getReader(), chunks = []; let total = 0;
  for (;;) {
    const {done,value} = await reader.read(); if (done) break;
    total += value.byteLength;
    if (total > 8192) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply({ok:true});
  if (req.method !== "POST") return reply({error:"method"},405);
  try {
    const anon = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_ANON_KEY"), {global:{headers:{authorization:req.headers.get("authorization") || ""}}});
    const {data:{user}} = await anon.auth.getUser();
    if (!user) return reply({error:"unauthenticated"},401);
    const raw = await readSmallBody(req); if (raw == null) return reply({error:"invalid"},400);
    let body; try { body = JSON.parse(raw); } catch (_) { return reply({error:"invalid"},400); }
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        Object.keys(body).some(k => !["action","kind","code","payload"].includes(k)) ||
        !["create","resolve"].includes(body.action) || !["friend","backup"].includes(body.kind) ||
        (body.action === "resolve" && (typeof body.code !== "string" || !/^\d{6}$/.test(body.code) || body.payload != null)) ||
        (body.action === "create" && body.code != null) ||
        (body.action === "create" && body.kind === "friend" && (typeof body.payload !== "string" || body.payload.length > 4096 || !/^[A-Za-z0-9+/]+$/.test(body.payload))) ||
        (body.action === "create" && body.kind === "backup" && body.payload != null)) return reply({error:"invalid"},400);
    const svc = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
    const {data:profile,error:profileError} = await svc.from("profiles").select("banned").eq("uid",user.id).maybeSingle();
    if (profileError) return reply({error:"unavailable"},503);
    if (profile?.banned) return reply({error:"forbidden"},403);
    for (let attempt=0; attempt < 8; attempt++) {
      const code = body.action === "create" ? randomCode() : body.code;
      const {data,error} = await svc.rpc("fl_short_code", {p_uid:user.id,p_action:body.action,p_kind:body.kind,p_code:code,p_payload:body.payload ?? null});
      if (error || !data) return reply({error:"unavailable"},503);
      if (data.error === "collision" && body.action === "create") continue;
      if (data.error) return reply({error:data.error},data.error === "rate_limited" ? 429 : data.error === "not_found" || data.error === "no_backup" ? 404 : 400);
      return reply(body.action === "create" ? {...data,code} : data);
    }
    return reply({error:"unavailable"},503);
  } catch (_) { return reply({error:"unavailable"},503); }
});
