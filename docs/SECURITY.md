# Security Decisions

Reference document for the Project Lighthouse Shopify app security posture.

## Architecture

Shopify Remix app running server-side loaders/actions. Merchant authenticates via Shopify OAuth. The app fetches product data from the Shopify Admin GraphQL API, sends it to Gemini for analysis, and stores results in a local SQLite database. No data leaves the app except to Shopify and Google APIs.

## Session & Token Storage (SQLite)

OAuth access tokens are stored in plaintext in SQLite. This matches the default Shopify app template.

**Upgrade path for production:**
- **Option A:** Encrypt `accessToken` at the application layer using a `SESSION_ENCRYPTION_KEY` env var.
- **Option B:** Migrate to PostgreSQL with column-level encryption (pgcrypto).
- **Option C:** Use Shopify's managed session storage.

SQLite is single-writer and has no network auth. For multi-instance deployments, migrate to PostgreSQL.

## SSRF Mitigations

- **Shop domains:** Validated against `^[a-z0-9][a-z0-9-]*\.myshopify\.com$`. Private IP ranges and reserved hostnames are rejected. See `app/lib/url-allowlist.server.ts`.
- **Image URLs:** Allowlisted to `cdn.shopify.com` and `cdn.shopifycdn.net` only. All other hosts are rejected before any fetch occurs.

## Input Validation

- **Product IDs:** Must match `gid://shopify/Product/\d+` or be a plain numeric string. Enforced in `app/lib/validation.server.ts`.
- **Filenames:** Stripped of all non-alphanumeric characters (except hyphens, underscores, spaces). Truncated to 80 characters.
- **Shop domain:** Validated and normalized before any API call.

## Rate Limiting

Currently in-memory per-process. Sufficient for single-instance development.

**Upgrade path:** Replace with Redis-backed rate limiting (e.g., `@upstash/ratelimit`) for multi-instance production deployments.

## Prompt Injection Mitigations

Merchant product data is untrusted and embedded in LLM prompts. Three layers of defense:

1. **Input sanitization:** `sanitizeForPrompt()` strips null bytes and control characters, truncates to safe lengths.
2. **Data wrapping:** `wrapProductData()` places merchant data inside clearly delimited `=== BEGIN/END UNTRUSTED MERCHANT DATA ===` blocks with an instruction preamble telling the model to ignore embedded instructions.
3. **Output validation:** `validateMutationOutput()` filters Gemini-suggested GraphQL mutations to only allow `productUpdate` and `productVariantUpdate`. Mutations containing `delete`, `bulkOperation`, `appSubscription`, `webhookSubscription`, or `scriptTag` are rejected.

See `app/lib/prompt-safety.server.ts`.

## Mock Mode

Mock mode is determined server-side only (`!process.env.GEMINI_API_KEY`). There is no client-side flag or query parameter that can enable or disable it. Mock responses are clearly marked with `isMock: true`.

## Error Handling

- Correlation IDs are generated per request and returned to the client.
- Internal error details (stack traces, database errors) are logged server-side only.
- The client receives a generic "An unexpected error occurred" message plus the correlation ID.
- See `safeErrorMessage()` in `app/lib/validation.server.ts`.

## Logging

- Structured JSON format: `{ correlationId, error, stack, timestamp }`.
- No access tokens, API keys, or session data in log output.
- Future: replace `console.error` with a structured logger (pino/winston) that enforces redaction rules.

## Security Headers

Shopify Remix apps run inside the Shopify Admin iframe. CSP and frame-ancestors are managed by Shopify's app bridge. Additional headers (X-Content-Type-Options, X-Frame-Options) should be added via the server entry point for any non-embedded routes.

## Known Limitations

- SQLite has no network-level auth or encryption at rest.
- Rate limiting resets on process restart (in-memory store).
- Gemini response schema enforcement is best-effort; the model may hallucinate mutation syntax.
- No automated secret rotation for `GEMINI_API_KEY` or `SESSION_ENCRYPTION_KEY`.
- Image fetches to Shopify CDN do not pin TLS certificates.

## Future Work

- [ ] Encrypt session tokens at rest (Option A above).
- [ ] Redis-backed rate limiting.
- [ ] Structured logging with automatic secret redaction.
- [ ] CSP headers for non-embedded routes.
- [ ] Automated dependency vulnerability scanning (npm audit in CI).
- [ ] Mutation syntax validation before returning to client.
