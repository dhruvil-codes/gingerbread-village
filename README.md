# Gingerbread Village

An interactive cozy winter gingerbread village built with React 19, TypeScript, and Vite. Light up handcrafted SVG gingerbread houses, read villager notes, switch between **Day**, **Cozy Night**, and **Blizzard** weather themes, and play the **Light Up the Village** treat-catching mini-game with Web Audio celesta chimes.

## Local Development & Preview

```bash
npm install
npm run dev
```

Build and preview the production bundle locally:

```bash
npm run build
npm run preview
```

The production preview runs at `http://127.0.0.1:4173`.

## Deploying to Vercel

This project uses standard Vite static output (`dist/`) with relative asset paths (`base: './'` in `vite.config.ts`).

### Option 1: Vercel CLI

```bash
npx vercel
# For production:
npx vercel --prod
```

### Option 2: Vercel Dashboard (Git Import)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Open [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the detected **Vite** preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**.

## Deploying to GitHub Pages

Because `vite.config.ts` sets `base: './'`, the compiled `dist/` bundle works on both root domains and repository subpaths (`https://<username>.github.io/<repo>/`) with no extra path changes.

### Option 1: GitHub Actions (Recommended)

Add `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then in your GitHub repository go to **Settings → Pages** and set **Source** to **GitHub Actions**.

### Option 2: Manual `gh-pages` Publish

```bash
npm run build
npx gh-pages -d dist
```
