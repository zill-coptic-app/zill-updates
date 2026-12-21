// Reads outbox/req.json, sends it to the FCM topic, writes outbox/last.json with the result.
// The phone never holds a Firebase credential: the key lives only in the FCM_SA_JSON secret.
import { readFileSync, writeFileSync } from "fs";
import { createSign } from "crypto";

const TOPIC = "zill_all";
const req = JSON.parse(readFileSync("outbox/req.json", "utf8"));
const at = new Date().toISOString();
const out = (o) => writeFileSync("outbox/last.json", JSON.stringify({ id: req.id, at, ...o }, null, 2));

const title = String(req.title || "ظِلّ").slice(0, 60);
const body = String(req.body || "").slice(0, 400);
if (!body) { out({ status: "error", error: "empty body" }); process.exit(0); }
if (req.dry) { out({ status: "dry", title, body }); process.exit(0); }

const sa = JSON.parse(process.env.FCM_SA || "{}");
if (!sa.private_key) { out({ status: "error", error: "no service account in secrets" }); process.exit(0); }

const b64u = (b) => Buffer.from(b).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const unsigned = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." +
  b64u(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: sa.token_uri, iat: now, exp: now + 3600 }));
const sig = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key);
const jwt = unsigned + "." + b64u(sig);

try {
  const tr = await fetch(sa.token_uri, { method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
  const tj = await tr.json();
  if (!tj.access_token) { out({ status: "error", error: "token: " + JSON.stringify(tj).slice(0, 300) }); process.exit(0); }
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { authorization: "Bearer " + tj.access_token, "content-type": "application/json" },
    body: JSON.stringify({ message: { topic: TOPIC, data: { title, body },
      android: { priority: "high" } } }) });
  const rj = await r.json().catch(() => ({}));
  if (r.ok) out({ status: "sent", message_id: rj.name || "", topic: TOPIC, title, body });
  else out({ status: "error", error: JSON.stringify(rj).slice(0, 400), http: r.status });
} catch (e) {
  out({ status: "error", error: String(e).slice(0, 300) });
}
