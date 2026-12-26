# Lunexa

Lunexa is a customizable social platform built with Next.js, TypeScript, Tailwind CSS and Supabase.

## Requirements
- Node.js 20.9+
- npm
- A Supabase project (free tier is enough to start)

## Local development
1. Clone the repository:
   `git clone https://github.com/stronezrobie-hub/lunexa.git`
2. Install dependencies:
   `npm install`
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase Project URL and publishable/anon key to `.env.local`.
5. Start the app:
   `npm run dev`
6. Open http://localhost:3000.

## Deploy to Vercel
Import this GitHub repository into Vercel. Add the same environment variables in Project Settings → Environment Variables, then deploy.

## Current status
The first commit establishes the Next.js app shell and a visual preview. Authentication and persistent profiles/themes must be connected to the dedicated Supabase project before they are production-ready. Never commit secrets or service-role keys.
