/**
 * URL allowlist and domain validation for SSRF protection.
 */

const SHOP_DOMAIN_PATTERN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i;

const PRIVATE_IP_PATTERNS = [
  /^127\./,           // 127.0.0.0/8
  /^10\./,            // 10.0.0.0/8
  /^172\.(1[6-9]|2\d|3[01])\./, // 172.16.0.0/12
  /^192\.168\./,      // 192.168.0.0/16
  /^169\.254\./,      // 169.254.0.0/16
];

const PRIVATE_HOSTNAMES = ["localhost", "::1"];

export const ALLOWED_IMAGE_HOSTS = [
  "cdn.shopify.com",
  "cdn.shopifycdn.net",
] as const;

/**
 * Validates that a domain matches the Shopify shop domain pattern
 * and is not a private/reserved address.
 *
 * @returns The validated domain string.
 * @throws If the domain is invalid or resolves to a private IP range.
 */
export function validateShopDomain(domain: string): string {
  if (!domain || typeof domain !== "string") {
    throw new Error("Shop domain is required");
  }

  const trimmed = domain.trim().toLowerCase();

  if (!SHOP_DOMAIN_PATTERN.test(trimmed)) {
    throw new Error(`Invalid shop domain: ${trimmed}`);
  }

  // Check the subdomain portion against private hostnames and IP patterns
  const subdomain = trimmed.replace(/\.myshopify\.com$/i, "");

  for (const hostname of PRIVATE_HOSTNAMES) {
    if (subdomain === hostname) {
      throw new Error(`Shop domain resolves to private address: ${trimmed}`);
    }
  }

  for (const pattern of PRIVATE_IP_PATTERNS) {
    if (pattern.test(subdomain)) {
      throw new Error(`Shop domain resolves to private IP range: ${trimmed}`);
    }
  }

  return trimmed;
}

/**
 * Validates that an image URL's hostname is in the allowed image hosts list.
 *
 * @returns true if the URL hostname is allowed, false otherwise.
 */
export function validateImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(parsed.hostname);
  } catch {
    return false;
  }
}
