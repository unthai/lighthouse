# Shopify App #1 (project-lighthouse) — Research Program

> Drop this file in the project root to activate autoresearch mode.
> Claude reads this, runs experiments autonomously, logs results to research-log.md.

---

## Goal

Improve TypeScript code quality and reduce bundle size of the Remix/Vite app.
Secondary: ensure all routes are type-safe and no unused imports exist.

---

## Metric

```bash
npm run build 2>&1 | tail -5
```

Success = build completes with 0 errors and 0 warnings.
If bundle size is reported, track it. Lower = better.

Baseline: run once to capture current warning count and bundle size.

---

## Target Files

```
app/                  # All routes and components
app/routes/           # Remix route files
app/components/       # Shared UI components
app/lib/              # Utility functions
```

---

## Constraints

1. **Build must pass** — never keep a change that breaks `npm run build`
2. **No changing Shopify API calls** — `shopify.server.ts` is read-only for this program
3. **No changing Prisma schema** — `prisma/` is off limits
4. **No removing features** — only optimize/refactor existing code
5. **No changing route paths** — URL structure must stay identical

---

## Hypotheses (Try in Order)

1. **Remove unused imports** — scan all `.tsx` files for imported symbols not referenced in the file
2. **Add missing TypeScript types** — replace `any` types with proper types in route loaders/actions
3. **Extract repeated UI patterns** — if 2+ routes share >20 lines of JSX, extract to a component
4. **Lazy-load heavy route components** — use Remix `defer()` + `Await` for non-critical data
5. **Reduce loader data size** — check if loaders return more fields than the UI actually uses
6. **Consolidate duplicate utility functions** — check `app/lib/` for functions doing similar things

---

## Off Limits

```
prisma/               # Database schema
shopify.server.ts     # Shopify API config
shopify.app.toml      # App config
node_modules/
.env
*.md                  # Docs (except research-log.md)
package.json
```

---

## Experiment Budget

- 20 experiments max per session
- Each experiment = one focused change
- Keep if build improves (fewer warnings, smaller bundle)
- Revert if build breaks or regresses

---

## Log

See `research-log.md` for full experiment history.
