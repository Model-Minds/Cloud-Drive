# Cloudrive

Version 1.0.0

Cloudrive is a private photo-storage website built with React, TypeScript, and Supabase.

## Features

- Email/password authentication
- Private image uploads
- Photo title and description metadata
- Signed image URLs
- Search by title or description
- Photo deletion
- Row-level security and private storage policies

## Local setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create a Supabase project at https://supabase.com.

3. In the Supabase SQL Editor, run `supabase/setup.sql`.

4. Copy `.env.example` to `.env` and add:

   ```text
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

   Find these values in **Supabase Project Settings > API**.

5. Start the app:

   ```powershell
   npm run dev
   ```

## Supabase authentication

For local development, Supabase email/password authentication is enabled in the Auth section. If email confirmation is enabled, check the confirmation email before signing in.

## GitHub Pages deployment

1. Push this repository to GitHub.
2. In **GitHub Settings > Secrets and variables > Actions**, add repository secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. In **GitHub Settings > Pages**, set **Source** to **GitHub Actions**.
4. Update Supabase Auth settings with your deployed site URL:
   - Add `https://<github-user>.github.io/<repository>/` to **Redirect URLs**.
   - Add the same URL to **Site URL**.
5. Push to the `main` branch. The workflow will build and deploy automatically.

For a repository named `cloud-drive`, the deployed base path is set automatically
to `/cloud-drive/`. For a custom domain, set the GitHub repository variable
`VITE_BASE_PATH` to `/`.

## Production build

```powershell
npm ci
npm run build
npm run preview
```
