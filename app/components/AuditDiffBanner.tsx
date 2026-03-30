import { Banner, InlineStack, Text, BlockStack, Badge } from "@shopify/polaris";
import type { AuditDiff } from "../lib/types";

interface AuditDiffBannerProps {
  diff: AuditDiff | null;
}

export function AuditDiffBanner({ diff }: AuditDiffBannerProps) {
  if (!diff) return null;

  const isImproved = diff.scoreDelta > 0;
  const isDeclined = diff.scoreDelta < 0;
  const deltaLabel = isImproved
    ? `+${diff.scoreDelta}`
    : String(diff.scoreDelta);

  const tone: "success" | "warning" | "info" = isImproved
    ? "success"
    : isDeclined
      ? "warning"
      : "info";

  const previousDate = new Date(diff.previousDate).toLocaleDateString();

  return (
    <Banner
      tone={tone}
      title={`Score ${deltaLabel} since last audit`}
    >
      <BlockStack gap="200">
        <Text as="p" variant="bodyMd">
          Previous score: {diff.previousScore}/100 on {previousDate}
        </Text>
        <InlineStack gap="300">
          {diff.resolvedGaps.length > 0 && (
            <Badge tone="success">
              {`${diff.resolvedGaps.length} gap${diff.resolvedGaps.length !== 1 ? "s" : ""} resolved`}
            </Badge>
          )}
          {diff.newGaps.length > 0 && (
            <Badge tone="critical">
              {`${diff.newGaps.length} new gap${diff.newGaps.length !== 1 ? "s" : ""}`}
            </Badge>
          )}
          {diff.unchangedGaps.length > 0 && (
            <Badge>
              {`${diff.unchangedGaps.length} unchanged`}
            </Badge>
          )}
        </InlineStack>
      </BlockStack>
    </Banner>
  );
}
