import type { ShopifyProduct, GtinReport } from "./types";

const VALID_GTIN_LENGTHS = new Set([8, 12, 13, 14]);

/**
 * Validate a GTIN check digit using the standard modulo-10 algorithm.
 *
 * Algorithm:
 *  1. Take all digits except the last (the check digit).
 *  2. From right to left, alternate multiplying by 3 and 1.
 *  3. Sum all results.
 *  4. Check digit = (10 - (sum % 10)) % 10.
 *  5. Compare with the actual last digit.
 */
function isValidGtinCheckDigit(barcode: string): boolean {
  const digits = barcode.split("").map(Number);
  if (digits.some((d) => isNaN(d))) return false;

  const payload = digits.slice(0, -1);
  const expectedCheckDigit = digits[digits.length - 1];

  let sum = 0;
  // Iterate from right to left over the payload
  for (let i = payload.length - 1; i >= 0; i--) {
    // The rightmost payload digit gets multiplied by 3,
    // then alternates: 3, 1, 3, 1, ...
    const position = payload.length - 1 - i;
    const multiplier = position % 2 === 0 ? 3 : 1;
    sum += payload[i] * multiplier;
  }

  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === expectedCheckDigit;
}

/**
 * Analyze the GTIN/barcode health of a Shopify product.
 *
 * Checks:
 *  - Coverage: how many variants have barcodes
 *  - Format: must be 8, 12, 13, or 14 digits
 *  - Check digit: validates the modulo-10 checksum
 *  - Duplicates: detects identical barcodes across variants
 */
export function analyzeGtinHealth(product: ShopifyProduct): GtinReport {
  const totalVariants = product.variants.length;
  let variantsWithGtin = 0;
  let variantsWithoutGtin = 0;
  const invalidGtins: GtinReport["invalidGtins"] = [];
  const barcodeToVariants = new Map<string, string[]>();

  for (const variant of product.variants) {
    const barcode = (variant.barcode ?? "").trim();

    if (barcode.length === 0) {
      variantsWithoutGtin++;
      continue;
    }

    variantsWithGtin++;

    // Check format: must be all digits
    if (!/^\d+$/.test(barcode)) {
      invalidGtins.push({
        variantId: variant.id,
        barcode,
        reason: "Contains non-numeric characters",
      });
    } else if (!VALID_GTIN_LENGTHS.has(barcode.length)) {
      invalidGtins.push({
        variantId: variant.id,
        barcode,
        reason: `Invalid length (${barcode.length} digits). Must be 8, 12, 13, or 14 digits`,
      });
    } else if (!isValidGtinCheckDigit(barcode)) {
      invalidGtins.push({
        variantId: variant.id,
        barcode,
        reason: "Invalid check digit (modulo-10 checksum failed)",
      });
    }

    // Track for duplicate detection
    const existing = barcodeToVariants.get(barcode);
    if (existing) {
      existing.push(variant.id);
    } else {
      barcodeToVariants.set(barcode, [variant.id]);
    }
  }

  // Find duplicates (barcodes used by more than one variant)
  const duplicateGtins: GtinReport["duplicateGtins"] = [];
  for (const [barcode, variantIds] of barcodeToVariants) {
    if (variantIds.length > 1) {
      duplicateGtins.push({ barcode, variantIds });
    }
  }

  const coveragePercent =
    totalVariants > 0
      ? Math.round((variantsWithGtin / totalVariants) * 100)
      : 0;

  return {
    totalVariants,
    variantsWithGtin,
    variantsWithoutGtin,
    coveragePercent,
    invalidGtins,
    duplicateGtins,
  };
}
