# Copywriting Fee App — Setup Guide

A single-page web app with one button. Click it → approve on Shopify → $800 charged to your store's billing, paid to your Partner account.

---

## Step 1 — Create the app in your Shopify Partner Dashboard

1. Log in to [partners.shopify.com](https://partners.shopify.com)
2. Go to **Apps** → **Create app** → **Create app manually**
3. Name: `Copywriting Fee` (anything you want)
4. App URL: leave blank for now, we'll fill it after deploy
5. Allowed redirection URL: leave blank for now
6. Click **Create app**
7. On the app page, copy your **Client ID** (= `SHOPIFY_API_KEY`) and **Client secret** (= `SHOPIFY_API_SECRET`)

**Important**: Do NOT submit this app to the App Store. Leave it as a draft/unpublished app. It works fine without being listed.

---

## Step 2 — Deploy to Railway (free, 2 minutes)

Railway handles HTTPS for you and has a free tier. Perfect for this.

1. Go to [railway.app](https://railway.app) → sign up with GitHub
2. Push this folder to a GitHub repo (or use Railway's direct upload)
3. Create **New Project** → **Deploy from GitHub repo**
4. Pick your repo
5. Go to **Variables** tab and add these:

```
SHOPIFY_API_KEY=paste_your_client_id
SHOPIFY_API_SECRET=paste_your_client_secret
SHOP_DOMAIN=yourstore.myshopify.com
APP_URL=https://your-project-name.up.railway.app
CHARGE_AMOUNT=800.00
CHARGE_NAME=Copywriting Fee
SCOPES=write_products
```

6. Railway will give you a public URL like `https://copywriting-fee.up.railway.app`
7. Copy that URL into `APP_URL`

---

## Step 3 — Connect the app back in Shopify Partner Dashboard

Go back to your app settings in Partners and fill in:

- **App URL**: `https://your-project-name.up.railway.app`
- **Allowed redirection URL(s)**: `https://your-project-name.up.railway.app/auth/callback`

Click **Save**.

---

## Step 4 — Install on your store (one-time)

1. Open `https://your-project-name.up.railway.app` in your browser
2. You'll see a button that says **"Install app on store first"**
3. Click it → you'll be taken to Shopify admin → click **Install**
4. You're redirected back to your app with the $800 button visible

---

## Step 5 — Use it

Every time you want to charge your store $800:

1. Open your app URL
2. Click **Pay the Copywriting Fee**
3. Shopify shows you an approval screen → click **Approve**
4. Charge is created. Money flows to your Partner account.

Your Partner account pays out to the bank account you registered on your Shopify payout schedule (usually monthly).

---

## Run locally (for testing first)

```bash
npm install
cp .env.example .env   # fill in values
npm start
```

For local testing, use `ngrok http 3000` to get a public HTTPS URL, then use that as `APP_URL`.

---

## Troubleshooting

- **"HMAC failed"** — double-check your `SHOPIFY_API_SECRET`
- **"userErrors: invalid charge"** — make sure store is on a paid Shopify plan (not trial, not dev store)
- **Token doesn't persist after restart** — this version uses in-memory storage. If you restart the server, reinstall via `/auth`. For production, swap `tokens` Map for a database.
- **"test: true" shows instead of real charge** — make sure you have `test: false` in server.js (already set in this version)

---

## Files

- `server.js` — entire app (one file, ~130 lines)
- `package.json` — dependencies
- `.env.example` — template for your credentials
