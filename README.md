# Proof Registry

Static demo site for document authenticity, status, and two-party approval flow.

## Free Deploy Options

### GitHub Pages

1. Create a new public GitHub repository, for example `proof-registry`.
2. Upload these files to the repository root:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `.nojekyll`
3. Open repository `Settings` -> `Pages`.
4. Set source to `Deploy from a branch`.
5. Choose branch `main` and folder `/root`.
6. Save and wait for GitHub Pages to publish the site.

The site will be available at:

```text
https://YOUR_GITHUB_USERNAME.github.io/proof-registry/
```

### Important

This is currently a static demo. Records are stored in browser `localStorage`, so each device has its own local registry.

For a shared registry across all users, add a backend and database later, for example Supabase Free + Cloudflare Pages or Vercel.
