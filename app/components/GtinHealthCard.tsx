import {
  Card,
  ProgressBar,
  Badge,
  Banner,
  BlockStack,
  InlineStack,
  Text,
  List,
} from "@shopify/polaris";
import type { GtinReport } from "../lib/types";

interface GtinHealthCardProps {
  report: GtinReport;
  productTitle: string;
}

function getCoverageTone(
  percent: number,
): "success" | "attention" | "critical" {
  if (percent === 100) return "success";
  if (percent >= 50) return "attention";
  return "critical";
}

function getProgressTone(percent: number): "success" | "critical" {
  return percent >= 50 ? "success" : "critical";
}

export function GtinHealthCard({ report, productTitle }: GtinHealthCardProps) {
  const coverageTone = getCoverageTone(report.coveragePercent);
  const progressTone = getProgressTone(report.coveragePercent);

  const hasMissing = report.variantsWithoutGtin > 0;
  const hasInvalid = report.invalidGtins.length > 0;
  const hasDuplicates = report.duplicateGtins.length > 0;
  const isHealthy = !hasMissing && !hasInvalid && !hasDuplicates;

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h2" variant="headingMd">
            GTIN Health
          </Text>
          <Badge tone={coverageTone} size="large">
            {`${report.coveragePercent}% coverage`}
          </Badge>
        </InlineStack>

        <BlockStack gap="200">
          <Text as="p" variant="bodyMd">
            Coverage: {report.variantsWithGtin} of {report.totalVariants}{" "}
            variants have barcodes ({report.coveragePercent}%)
          </Text>
          <ProgressBar
            progress={report.coveragePercent}
            tone={progressTone}
            size="small"
          />
        </BlockStack>

        {isHealthy && (
          <Banner tone="success" title="All GTINs valid">
            <Text as="p" variant="bodySm">
              Every variant on &quot;{productTitle}&quot; has a valid GTIN
              barcode. AI agents can cross-reference this product across all
              platforms.
            </Text>
          </Banner>
        )}

        {hasMissing && (
          <Banner tone="warning" title={`${report.variantsWithoutGtin} variants missing barcodes`}>
            <List>
              {report.variantsWithoutGtin > 0 &&
                Array.from({ length: Math.min(report.variantsWithoutGtin, 10) }).map(
                  (_, idx) => (
                    <List.Item key={`missing-placeholder-${idx}`}>
                      Variant without barcode
                    </List.Item>
                  ),
                )}
            </List>
          </Banner>
        )}

        {hasInvalid && (
          <Banner tone="critical" title={`${report.invalidGtins.length} invalid GTINs`}>
            <List>
              {report.invalidGtins.slice(0, 10).map((entry) => (
                <List.Item key={entry.variantId}>
                  {entry.barcode} &mdash; {entry.reason}
                </List.Item>
              ))}
            </List>
          </Banner>
        )}

        {hasDuplicates && (
          <Banner tone="warning" title={`${report.duplicateGtins.length} duplicate GTINs`}>
            <List>
              {report.duplicateGtins.slice(0, 10).map((entry) => (
                <List.Item key={entry.barcode}>
                  {entry.barcode} is used by {entry.variantIds.length} variants
                </List.Item>
              ))}
            </List>
          </Banner>
        )}

        {!isHealthy && (
          <Banner tone="info" title="Why this matters">
            <Text as="p" variant="bodySm">
              AI agents use GTINs to match your product across Google Shopping,
              ChatGPT, and other platforms. Without a valid GTIN, agents cannot
              cross-reference your product — limiting discoverability and
              preventing automated purchases.
            </Text>
          </Banner>
        )}
      </BlockStack>
    </Card>
  );
}
