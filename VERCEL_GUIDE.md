# Deploying to Vercel

The repository is a Next.js app, so Vercel needs no build settings.

## New project

1. Push the repository to GitHub.
2. On vercel.com choose **Add New > Project** and import `webkeith/webflow-collection`.
   - If the repository is not listed, click **Adjust GitHub App Permissions** and give the Vercel app access to it.
3. Leave everything as detected: Framework **Next.js**, root directory `./`, no environment variables.
4. Click **Deploy**.

`npm run build` runs `scripts/build-library.ts` (which generates the block data and previews from `templates/`) and then `next build`.

## Existing project that used the Python build

1. Open **Settings > Build and Deployment**.
2. Set **Framework Preset** to **Next.js** and remove any overrides for Install Command, Build Command and Output Directory.
3. Redeploy from the branch that holds the Next.js app.

To try the conversion before switching production, push it as a branch (for example `nextjs`). Vercel builds a preview URL for the branch and production stays on `main` until you merge.

## After deploying

- Every push to the production branch deploys; other branches get preview URLs.
- Custom domain: **Settings > Domains > Add**.
- Node.js version: 20 or newer (**Settings > Build and Deployment > Node.js Version**).

## If the build fails

| Log message | Cause and fix |
|---|---|
| `selector not found` | A block in `meta.json` points at a selector that is not in that template's `index.html` |
| `ix2 invalid` | An interaction in `meta.json` targets a class that is not inside its block |
| `ENOENT ... images/...` | A file named in `images.json` is not committed in `images/` |
| `Cannot find module 'lib/generated/index.json'` | The build ran `next build` without `npm run library`; use `npm run build` |
| Python or `requirements.txt` errors | The project still has the old build settings; see "Existing project" above |
