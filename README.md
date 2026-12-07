# Deutsch mit Herr Abdallah — Personal Teaching Manager

Mobile-first React + Vite app using Supabase Auth and the existing `teaching_groups`, `course_levels`, and `sessions` tables.

## Local setup
1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable/anon key only).
4. Run `npm run dev`.

## Deploy
Import this folder/repository into Vercel. Set the two environment variables above in Project Settings → Environment Variables, then deploy. Build command: `npm run build`; output directory: `dist`.

## Important database note
The current UI assumes the existing schema fields created in Supabase. It uses `course_levels.status = 'active' | 'completed'`, and group fee is the total fee for the group/course level. It does not multiply fees by student count. Supabase Auth must be enabled; users must sign in before records can be accessed under RLS.

## Current scope
Dashboard, group creation/listing, weekly schedule, course fee overview, archive view, and one-tap session progress are included. Payment editing, session date/topic management, due-date automation verification, exports, and push notifications remain follow-up features before calling this a complete production release.
