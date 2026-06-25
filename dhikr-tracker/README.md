# ☪️ Drood & Ayta-e-Karima Tracker

A private group tracker for collective Islamic recitations — Drood (Salawat) and Ayta-e-Karima. Built with Next.js, Supabase, and deployable free on Vercel.

---

## ✨ Features

- 👤 **Username + 4-digit PIN** accounts (no email required)
- 📿 **Live group totals** with animated tasbih-style progress rings
- 🌙 **Drood auto-resets** at 125,000 with celebration screen + optional WhatsApp notification
- 🔄 **Manual admin reset** for both Drood and Ayta-e-Karima
- 📋 **Full activity log** — every entry with who added what and when
- 🔴 **Real-time updates** — all group members see counts update live
- ⚙️ **Admin panel** — manage users, toggle admin rights, reset counters
- 💬 **WhatsApp Business API** integration for group notifications

---

## 🚀 Setup Guide (Free — 20 minutes)

### Step 1: Supabase (Free Database)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project**, choose a name (e.g. `dhikr-tracker`) and set a database password
3. Wait ~2 minutes for the project to provision
4. Go to **SQL Editor** (left sidebar) → **New query**
5. Paste the entire contents of `supabase-schema.sql` and click **Run**
6. Go to **Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Step 2: GitHub (Free Hosting Trigger)

1. Create a new repository at [github.com/new](https://github.com/new)
2. Upload all project files (or use `git push`)

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/dhikr-tracker.git
git push -u origin main
```

### Step 3: Vercel (Free Deployment)

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **Add New → Project** and import your repository
3. In the **Environment Variables** section, add:

```
NEXT_PUBLIC_SUPABASE_URL      = https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGci...
```

4. Click **Deploy** — done! Your app will be live at `https://your-app.vercel.app`

### Step 4: Create the First Admin Account

1. Open your deployed app and register a new account
2. Go to your Supabase project → **Table Editor → users**
3. Find your username row and set `is_admin` to `true`
4. Sign out and back in — you'll now see the Admin panel

---

## 💬 WhatsApp Setup (Optional)

To send automatic WhatsApp notifications when 125,000 Drood is reached:

### Prerequisites
- A **WhatsApp Business Account** (free at [business.facebook.com](https://business.facebook.com))
- A **Facebook Developer App** with WhatsApp product added

### Steps

1. Go to [developers.facebook.com](https://developers.facebook.com) → My Apps → Create App
2. Add the **WhatsApp** product to your app
3. Under WhatsApp → Getting Started, find:
   - **Temporary access token** (or generate permanent one)
   - **Phone Number ID**
4. For the **Group ID**: You need to use the WhatsApp API to get your group's chat ID.
   - Send a message to your group from the WhatsApp Business number
   - Use the API to retrieve recent messages and find the group's `to` field
5. Add to Vercel Environment Variables:

```
WHATSAPP_API_TOKEN        = EAAxxxxxxx...
WHATSAPP_PHONE_NUMBER_ID  = 1234567890
WHATSAPP_GROUP_ID         = 120363xxxxxx@g.us
```

6. Redeploy on Vercel for changes to take effect

> **Note:** The free WhatsApp Business API tier allows up to 1,000 unique conversations/month. For a small group tracker, this is more than enough.

---

## 📁 Project Structure

```
dhikr-tracker/
├── pages/
│   ├── _app.tsx          # App wrapper with toast notifications
│   ├── index.tsx         # Main dashboard (all tabs)
│   ├── auth.tsx          # Login / Register page
│   └── api/
│       └── notify.ts     # WhatsApp notification API route
├── components/
│   └── ProgressRing.tsx  # Animated tasbih-style SVG ring
├── lib/
│   ├── supabase.ts       # Supabase client + TypeScript types
│   └── auth.ts           # PIN hashing + session management
├── styles/
│   └── globals.css       # Design system (midnight navy + gold theme)
├── supabase-schema.sql   # Run this in Supabase SQL Editor
├── vercel.json           # Vercel deployment config
├── .env.local.example    # Environment variable template
└── README.md
```

---

## 🔐 Security Notes

- PINs are hashed with **SHA-256** before storing — never stored in plain text
- Row Level Security (RLS) is enabled on all Supabase tables
- Session is stored in browser `localStorage` — users stay logged in between visits
- Admin actions (resets) are permanently logged in the `reset_log` table

---

## 🎯 Usage

### For Members
1. Register with a username and 4-digit PIN
2. After each dhikr session, open the app and enter your count
3. Watch the group progress ring grow together

### For Admins
- **Admin Panel** shows all users and lets you toggle admin rights
- **Reset Drood** — use after the group completes 125,000 (or manually any time)
- **Reset Ayta-e-Karima** — manual reset whenever the group decides
- Both resets are logged with who did it and when

---

## 🤝 Contributing / Customization

- Change the **Drood target** (125,000) in `pages/index.tsx` → `const DROOD_TARGET = 125000`
- Add more dhikr types by extending the `entries` table schema
- Modify the Arabic text/du'as displayed in the UI

---

*May Allah ﷻ accept the efforts of everyone who uses this tool. آمين*
