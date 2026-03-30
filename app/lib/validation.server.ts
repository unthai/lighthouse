/**
 * Shared validation and error-sanitization utilities.
 * All functions are safe to call from server-side route handlers.
 */
import { logger } from "./logger.server";

/**
 * Validates that a request has a JSON content type.
 * Returns null if valid, or an error message string if invalid.
 */
export function validateJsonContentType(request: Request): string | null {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return "Content-Type must be application/json.";
  }
  return null;
}

const SHOPIFY_GID_REGEX = /^gid:\/\/shopify\/Product\/\d+$/;
const MAX_PRODUCT_ID_LENGTH = 100;
const MAX_FILENAME_LENGTH = 80;
const SAFE_FILENAME_CHARS = /[^a-zA-Z0-9_\- ]/g;

/**
 * Validates and normalizes a Shopify product ID.
 * Accepts either a full GID (`gid://shopify/Product/123`) or a plain numeric string (`123`).
 * Returns the normalized GID format.
 * @throws {Error} with a user-safe message on invalid input.
 */
export function validateProductId(input: unknown): string {
  if (typeof input !== "string" || input.length === 0) {
    throw new Error("Product ID is required.");
  }

  const trimmed = input.trim();

  if (trimmed.length > MAX_PRODUCT_ID_LENGTH) {
    throw new Error("Product ID is too long.");
  }

  // Already in GID format
  if (SHOPIFY_GID_REGEX.test(trimmed)) {
    return trimmed;
  }

  // Plain numeric string — normalize to GID
  if (/^\d+$/.test(trimmed)) {
    return `gid://shopify/Product/${trimmed}`;
  }

  throw new Error("Invalid product ID format. Provide a numeric ID or a Shopify GID.");
}

/**
 * Strips unsafe characters from a string so it can be used in a filename.
 * Replaces spaces with hyphens, lowercases, and limits to 80 characters.
 * Returns `"unnamed"` if the result is empty after sanitization.
 */
export function sanitizeForFilename(input: string): string {
  const sanitized = input
    .replace(SAFE_FILENAME_CHARS, "")
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, MAX_FILENAME_LENGTH);

  return sanitized.length > 0 ? sanitized : "unnamed";
}

/**
 * Produces a generic, user-safe error response with a correlation ID.
 * Logs the real error details to console for debugging.
 */
export function safeErrorMessage(
  error: unknown,
  correlationId: string,
): { userMessage: string; correlationId: string } {
  const realMessage =
    error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  logger.error("Unhandled server error", {
    correlationId,
    error: realMessage,
    stack,
  });

  return {
    userMessage: "An unexpected error occurred. Please try again.",
    correlationId,
  };
}
