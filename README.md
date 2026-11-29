# Fitness OS

A mobile-first personal fitness operating system built with Next.js, TypeScript, Supabase and OpenAI.

## Current status

This is the initial UI scaffold. The dashboard currently contains illustrative sample values and local-only interactions. Authentication, database persistence, AI extraction, workout execution, reporting and production PWA service-worker support are not yet enabled.

## Stack

- Next.js App Router + React + TypeScript
- Tailwind CSS
- Supabase (Postgres, Auth, private Storage, Row Level Security)
- OpenAI API (server-side only)
- Vercel deployment

## Local development

1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your Supabase public URL/key.
4. Run `npm run dev`.

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase publishable/anon key. Never use a service-role key here.
- `OPENAI_API_KEY`: server-side OpenAI key. Never expose it with a `NEXT_PUBLIC_` prefix.

Set production values in Vercel Project Settings → Environment Variables. Do not commit `.env.local`.

## Security baseline

- Keep the Supabase service-role key server-side only if a future server workflow explicitly requires it.
- Enable RLS on every user-owned table and scope rows to `auth.uid()`.
- Store progress photos and uploads in private buckets; use short-lived signed URLs.
- Validate and rate-limit AI endpoints; treat model output as untrusted and require user review before writes.

## Roadmap

1. Auth, profile and RLS-protected schema/migrations.
2. Nutrition logging, food library and macro targets.
3. Workout plans, session logging, exercise history and PRs.
4. Measurements, recovery, hydration and supplement tracking.
5. Server-side AI extraction with confirmation workflow.
6. Analytics, exports, reminders, tests and full PWA install/offline behavior.

## Health and safety

Targets are editable estimates, not prescriptions. Supplement label facts must be stored separately from recommendations. Do not auto-activate supplements marked on hold or generate medical diagnoses/dosing advice.
