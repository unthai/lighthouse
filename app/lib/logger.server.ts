/**
 * Minimal structured logger.
 * Outputs JSON lines to stdout (info/warn) and stderr (error).
 * Redacts sensitive values from the context object.
 */

const REDACT_KEYS = new Set([
  "accesstoken",
  "apikey",
  "api_key",
  "password",
  "secret",
  "barcode",
  "token",
]);

function redact(context: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    if (REDACT_KEYS.has(key.toLowerCase())) {
      result[key] = "[REDACTED]";
    } else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      result[key] = redact(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function formatLine(
  level: string,
  message: string,
  context?: Record<string, unknown>,
): string {
  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  if (context && Object.keys(context).length > 0) {
    entry.context = redact(context);
  }
  return JSON.stringify(entry);
}

export const logger = {
  info(message: string, context?: Record<string, unknown>): void {
    process.stdout.write(formatLine("info", message, context) + "\n");
  },

  warn(message: string, context?: Record<string, unknown>): void {
    process.stdout.write(formatLine("warn", message, context) + "\n");
  },

  error(message: string, context?: Record<string, unknown>): void {
    process.stderr.write(formatLine("error", message, context) + "\n");
  },
};
