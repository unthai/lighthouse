# BYOK (Bring Your Own Key) — Feature Spec

**Status:** Planned (Pro/Agency tier feature)
**Priority:** v1.2

---

## Overview

Let merchants use their own AI API key and choose their preferred model. This:
- Removes our API cost entirely for paying customers
- Gives power users control over quality vs speed
- Adds a premium differentiator for Pro/Agency tiers

---

## Supported Providers

| Provider | Models | Key Format |
|----------|--------|-----------|
| **Google Gemini** (default) | gemini-2.5-pro, gemini-2.0-flash, gemini-2.0-flash-lite | `AIza...` |
| **Anthropic Claude** | claude-haiku-4-5, claude-sonnet-4-6, claude-opus-4-6 | `sk-ant-...` |
| **OpenAI** | gpt-4o, gpt-4o-mini | `sk-...` |
| **Groq** (free tier) | llama-3.1-70b, mixtral-8x7b | `gsk_...` |

---

## UI: Settings Page

New route: `app/routes/app.settings.tsx`

```
AI Model Settings
━━━━━━━━━━━━━━━━
Provider:     [Gemini (Default) ▼]
Model:        [gemini-2.0-flash ▼]
API Key:      [••••••••••••FlPi   ] [Test Key]
Status:       ✓ Valid — 1,247 requests remaining today

┌─ Preset Configurations ──────────────────────┐
│ ⚡ Fast & Free    Gemini Flash (default key)  │
│ 🎯 Best Quality  Gemini 2.5 Pro              │
│ 🔒 Your Key      Use your own API key        │
└──────────────────────────────────────────────┘
```

---

## Data Model

```prisma
model ShopSettings {
  id            String  @id @default(cuid())
  shopDomain    String  @unique
  aiProvider    String  @default("gemini")     // gemini, anthropic, openai, groq
  aiModel       String  @default("gemini-2.0-flash")
  customApiKey  String? // encrypted, merchant's own key
  useCustomKey  Boolean @default(false)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

---

## Implementation Notes

### Key Storage
- Encrypt API keys at rest using `SESSION_ENCRYPTION_KEY` env var
- Never log or return the full key — show only last 4 chars
- Keys stored per-shop in ShopSettings table

### Model Abstraction
- Create `app/lib/ai-provider.server.ts` with a unified interface:
  ```typescript
  interface AiProvider {
    analyze(prompt: string, schema: object): Promise<object>;
    analyzeWithImage(prompt: string, images: Buffer[], schema: object): Promise<object>;
  }
  ```
- Factory function: `getAiProvider(shopDomain: string): AiProvider`
- Reads ShopSettings to determine provider/model/key
- Falls back to default Gemini Flash with our key

### Claude Integration
- Use `@anthropic-ai/sdk` package
- Claude doesn't support `responseSchema` like Gemini — use tool_use for structured output
- Claude vision via base64 image in message content

### OpenAI Integration
- Use `openai` package
- Supports `response_format: { type: "json_schema" }` similar to Gemini
- Vision via image_url in content array

### Groq Integration
- Same API format as OpenAI (compatible SDK)
- Free tier: 30 req/min, good for batch

---

## Tier Gating

| Feature | Free | Starter | Pro | Agency |
|---------|------|---------|-----|--------|
| Default model (our key) | Flash | Flash | Pro | Pro |
| Choose model | No | No | Yes | Yes |
| BYOK (own API key) | No | No | Yes | Yes |
| Claude/OpenAI support | No | No | Yes | Yes |

---

## API Key Validation

When merchant enters a key, test it before saving:

```typescript
async function validateApiKey(provider: string, key: string): Promise<boolean> {
  // Send a minimal request to verify the key works
  // Gemini: list models
  // Claude: send a tiny message
  // OpenAI: list models
  // Return true/false
}
```

---

## Migration Path

1. Add `ShopSettings` model to Prisma schema
2. Create `app/lib/ai-provider.server.ts` abstraction
3. Update `gemini.server.ts` and `simgym.server.ts` to use the provider abstraction
4. Create `app/routes/app.settings.tsx` UI
5. Add settings link to NavMenu
