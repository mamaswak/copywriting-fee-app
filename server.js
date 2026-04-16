// Copywriting Fee App
// A single button that charges $800 to your Shopify store each click
// Uses Shopify Billing API (appPurchaseOneTimeCreate)

import express from "express";
import crypto from "crypto";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const {
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOP_DOMAIN,       // "yourstore.myshopify.com"
  APP_URL,           // "https://your-app.up.railway.app"
  SCOPES = "write_products",
  CHARGE_AMOUNT = "800.00",
  CHARGE_NAME = "Copywriting Fee",
} = process.env;

const PORT = process.env.PORT || 3000;
const API_VERSION = "2025-01";

const tokens = new Map();

const app = express();
app.use(express.json());

// HOME — the big button
app.get("/", (req, res) => {
  const installed = tokens.has(SHOP_DOMAIN);
  res.send(`<!DOCTYPE html>
<html><head><title>Copywriting Fee</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:-apple-system,system-ui,sans-serif;max-width:520px;margin:80px auto;padding:24px;text-align:center;background:#fafafa}
.card{background:#fff;padding:48px 32px;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,.06)}
h1{margin:0 0 8px;font-size:28px}p{color:#666;margin:0 0 32px}
.amount{font-size:48px;font-weight:700;margin:16px 0}
.sub{font-size:14px;color:#888;margin-bottom:32px}
button,.btn{background:#000;color:#fff;border:none;padding:16px 32px;font-size:17px;font-weight:600;border-radius:12px;cursor:pointer;width:100%;text-decoration:none;display:inline-block;box-sizing:border-box}
button:hover,.btn:hover{background:#222}.install{background:#5c6ac4}
.status{margin-top:24px;font-size:13px;color:#999}
</style></head><body>
<div class="card">
<h1>Copywriting Fee</h1>
<p>Charge your store via Shopify Billing</p>
<div class="amount">$${CHARGE_AMOUNT}</div>
<div class="sub">One-time charge per click</div>
${installed
  ? `<form action="/charge" method="POST"><button type="submit">Pay the Copywriting Fee</button></form>`
  : `<a class="btn install" href="/auth">Install app on store first</a>`}
<div class="status">Store: ${SHOP_DOMAIN}<br>Status: ${installed ? "✅ Installed" : "⚠️ Not installed yet"}</div>
</div></body></html>`);
});

// OAUTH install
app.get("/auth", (req, res) => {
  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${APP_URL}/auth/callback`;
  const url = `https://${SHOP_DOMAIN}/admin/oauth/authorize?client_id=${SHOPIFY_API_KEY}&scope=${SCOPES}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}`;
  res.redirect(url);
});

app.get("/auth/callback", async (req, res) => {
  const { code, shop } = req.query;
  if (!code || !shop) return res.status(400).send("Missing params");
  if (!verifyHmac(req.query, SHOPIFY_API_SECRET)) return res.status(400).send("HMAC failed");

  const r = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: SHOPIFY_API_KEY, client_secret: SHOPIFY_API_SECRET, code }),
  });
  const { access_token } = await r.json();
  tokens.set(shop, access_token);
  console.log(`✅ Installed on ${shop}`);
  res.redirect("/");
});

// CHARGE — button action
app.post("/charge", async (req, res) => {
  const token = tokens.get(SHOP_DOMAIN);
  if (!token) return res.redirect("/auth");

  const mutation = `
    mutation {
      appPurchaseOneTimeCreate(
        name: "${CHARGE_NAME}"
        price: { amount: ${CHARGE_AMOUNT}, currencyCode: USD }
        returnUrl: "${APP_URL}/charge/callback"
        test: false
      ) {
        appPurchaseOneTime { id status }
        confirmationUrl
        userErrors { field message }
      }
    }`;

  const r = await fetch(`https://${SHOP_DOMAIN}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query: mutation }),
  });
  const data = await r.json();
  const result = data.data?.appPurchaseOneTimeCreate;
  if (!result || result.userErrors?.length) {
    return res.status(400).send(`Error: ${JSON.stringify(result?.userErrors || data)}`);
  }
  res.redirect(result.confirmationUrl);
});

// CALLBACK after approval
app.get("/charge/callback", (req, res) => {
  const { charge_id } = req.query;
  res.send(`<!DOCTYPE html><html><head><title>Approved</title>
<style>body{font-family:sans-serif;text-align:center;padding:80px}</style></head><body>
<h1>✅ Charge Approved</h1>
<p>Charge ID: ${charge_id || "n/a"}</p>
<p>Amount: $${CHARGE_AMOUNT}</p>
<p><a href="/">← Back</a></p></body></html>`);
});

function verifyHmac(query, secret) {
  const { hmac, signature, ...rest } = query;
  if (!hmac) return false;
  const message = Object.keys(rest).sort().map(k => `${k}=${rest[k]}`).join("&");
  const computed = crypto.createHmac("sha256", secret).update(message).digest("hex");
  try { return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(computed)); }
  catch { return false; }
}

app.listen(PORT, () => console.log(`🚀 Running on port ${PORT} — ${APP_URL || `http://localhost:${PORT}`}`));
