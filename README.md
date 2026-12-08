# PostFlow — One-Click YouTube Shorts & Instagram Reels Publisher

PostFlow is a full-stack Next.js 14 (App Router) web app and installable PWA for uploading, composing, publishing, and scheduling vertical videos/reels to **YouTube** and **Instagram** in one click.

## Tech Stack
- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui primitives, Framer Motion, Sonner toasts, `canvas-confetti`
- **Backend & Data**: Supabase (Auth, Postgres with RLS, Storage for resumable uploads), Zod validation, AES-256-GCM OAuth token encryption
- **Scheduler**: BullMQ + Redis worker (`worker/index.ts`) with 3x exponential backoff retries + `/api/cron/process-scheduled` fallback for Supabase Cron / Vercel Cron
- **Notifications**: In-app toasts + Resend transactional emails
- **PWA**: `public/manifest.json` + `public/sw.js` service worker

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
cp .env.example .env.local
```

> **Instant Preview Mode**: `.env.example` ships with `NEXT_PUBLIC_DEMO_MODE=true`. You can run `npm run dev` immediately to explore the Dashboard, 9:16 Uploader/Frame Extractor, Composer, Drag-to-Reschedule Calendar, Accounts, and Settings with realistic demo data before configuring external APIs.

### 2. Set Up Supabase
1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Open the **SQL Editor** and run `supabase/migrations/001_initial_schema.sql` (creates tables, RLS policies, indexes, and the `media` Storage bucket).
3. Copy your Project URL, `anon` key, and `service_role` key into `.env.local`.
4. Generate a 32-byte encryption key for OAuth tokens:
   ```bash
   openssl rand -hex 32
   ```
   Paste it into `TOKEN_ENCRYPTION_KEY` in `.env.local`.

### 3. Set Up Google Cloud & YouTube Data API v3
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a new project.
2. Navigate to **APIs & Services → Library** and enable **YouTube Data API v3**.
3. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External**, fill in App Name (`PostFlow`) and support email.
   - Add scopes:
     - `https://www.googleapis.com/auth/youtube.upload`
     - `https://www.googleapis.com/auth/youtube.readonly`
     - `https://www.googleapis.com/auth/userinfo.profile`
   - Add your Google account under **Test Users** while in Testing mode.
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URI:
     - Local: `http://localhost:3000/api/auth/youtube/callback`
     - Production: `https://yourdomain.com/api/auth/youtube/callback`
5. Copy **Client ID** and **Client Secret** to `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 4. Set Up Meta Developer App & Instagram Graph API
> **Prerequisite**: Your Instagram account must be a **Business** or **Creator** account linked to a **Facebook Page**.

1. Go to [Meta for Developers](https://developers.facebook.com/apps/) → **Create App** → choose **Business** type.
2. Add **Facebook Login for Business** and **Instagram Graph API** products.
3. Under **Facebook Login → Settings**, add **Valid OAuth Redirect URIs**:
   - Local: `http://localhost:3000/api/auth/instagram/callback`
   - Production: `https://yourdomain.com/api/auth/instagram/callback`
4. Required permissions (request in **App Review → Permissions and Features** before going live for non-admin users):
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`
   - `business_management`
5. Copy **App ID** and **App Secret** to `META_APP_ID` and `META_APP_SECRET`.

### 5. Set Up Redis (BullMQ Worker) & Email (Resend)
1. Start local Redis (e.g., `docker run -p 6379:6379 redis:7-alpine`) or paste an [Upstash Redis](https://upstash.com/) `rediss://...` URL into `REDIS_URL`.
2. (Optional) Add your [Resend](https://resend.com/) API key to `RESEND_API_KEY` for publish/failure emails.

### 6. Run the App & Background Worker
```bash
# Terminal 1 — Next.js App
npm run dev

# Terminal 2 — BullMQ Background Worker (processes scheduled posts + 3x retries)
npm run worker
```

Open [http://localhost:3000](http://localhost:3000).

---

## Platform Media Specs Enforced by PostFlow
| Platform | Format | Aspect Ratio | Max Duration | Caption / Title Limit |
| :--- | :--- | :--- | :--- | :--- |
| **Instagram Reels** | MP4 / H.264 + AAC | 9:16 recommended | 90 seconds | 2,200 chars, max 30 hashtags |
| **YouTube Shorts** | MP4 / MOV | 9:16 vertical | 60 seconds (Shorts mode) | Title 100 chars, Desc 5,000 chars |

## Alternative Scheduler: Supabase Cron
If you deploy to Vercel without a persistent BullMQ worker process, configure Supabase `pg_cron` (or Vercel Cron) to hit `POST /api/cron/process-scheduled` every minute with header `Authorization: Bearer <CRON_SECRET>`.
