# Optional legacy CLI deployment

The active native Express deployment is recommended. The files in this directory are deliberately inactive. If your instructor requires tsup, follow the root README's optional setup, which installs a real package and refreshes the lockfile before use. The example emits ESM because package.json has type: module. It keeps native bcrypt external and uses Node 24 as target. Do not enable the legacy config on a Git-only build without a strategy to generate dist before Vercel sees it.

Only for an explicitly required legacy CLI deployment, build locally first, verify the generated `dist/server.js`, then copy `deployment/vercel.legacy.json.example` to `vercel.json` and remove `dist` from `.vercelignore`. Check that the actual upload includes dist, ensure `node_modules` and secrets remain excluded, and use `vercel` for preview before `vercel --prod`. Legacy config bypasses standard project build settings. No legacy build or live deployment was verified here.
