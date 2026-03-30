import {
  Card,
  InlineStack,
  BlockStack,
  ProgressBar,
  Badge,
  Text,
  Box,
} from "@shopify/polaris";

interface DualScoreCardProps {
  ucpScore: number;
  acpScore: number;
  ucpGapCount: number;
  acpGapCount: number;
}

function getScoreTone(score: number): "success" | "attention" | "critical" {
  if (score >= 70) return "success";
  if (score >= 40) return "attention";
  return "critical";
}

function getProgressTone(score: number): "success" | "critical" {
  return score >= 40 ? "success" : "critical";
}

function ScoreColumn({
  label,
  subtitle,
  score,
  gapCount,
}: {
  label: string;
  subtitle: string;
  score: number;
  gapCount: number;
}) {
  const tone = getScoreTone(score);
  const progressTone = getProgressTone(score);

  return (
    <Box minWidth="200px" width="100%">
      <BlockStack gap="300">
        <BlockStack gap="100">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h3" variant="headingMd">
              {label}
            </Text>
            <Badge tone={tone} size="large">
              {String(score)}
            </Badge>
          </InlineStack>
          <Text as="p" variant="bodySm" tone="subdued">
            {subtitle}
          </Text>
        </BlockStack>
        <ProgressBar progress={score} tone={progressTone} size="small" />
        <Text as="p" variant="bodySm" tone="subdued">
          {gapCount} {gapCount === 1 ? "gap" : "gaps"} found
        </Text>
      </BlockStack>
    </Box>
  );
}

export function DualScoreCard({
  ucpScore,
  acpScore,
  ucpGapCount,
  acpGapCount,
}: DualScoreCardProps) {
  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">
          Protocol Readiness
        </Text>
        <InlineStack gap="800" wrap align="center">
          <ScoreColumn
            label="UCP Score"
            subtitle="Google + Shopify"
            score={ucpScore}
            gapCount={ucpGapCount}
          />
          <ScoreColumn
            label="ACP Score"
            subtitle="ChatGPT + Stripe"
            score={acpScore}
            gapCount={acpGapCount}
          />
        </InlineStack>
      </BlockStack>
    </Card>
  );
}
