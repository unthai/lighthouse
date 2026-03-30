/**
 * Startup environment validation.
 * Imported early in the app lifecycle to fail fast on missing config.
 */

const REQUIRED_VARS = ["DATABASE_URL"] as const;

const OPTIONAL_VARS_WITH_WARNINGS = [
  { name: "GEMINI_API_KEY", fallback: "Mock mode will be used for AI analysis." },
  { name: "SHOPIFY_API_KEY", fallback: "Shopify OAuth will not work." },
] as const;

export function validateEnvironment(): void {
  const missing: string[] = [];

  for (const varName of REQUIRED_VARS) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
      `Check your .env file or environment configuration.`,
    );
  }

  for (const { name, fallback } of OPTIONAL_VARS_WITH_WARNINGS) {
    if (!process.env[name]) {
      console.warn(`[lighthouse] Warning: ${name} is not set. ${fallback}`);
    }
  }
}

// Run validation on module import
validateEnvironment();
