import { Card, Text, Box, InlineStack, BlockStack, ProgressBar, Badge, Divider, Banner } from "@shopify/polaris";
import type { AuditResult } from "../lib/types";

interface ScoreCardProps {
  audit: AuditResult;
}

function getScoreColor(score: number): "success" | "attention" | "critical" {
  if (score >= 70) return "success";
  if (score >= 40) return "attention";
  return "critical";
}

function getProgressTone(score: number): "success" | "critical" {
  return score >= 40 ? "success" : "critical";
}

function getScoreLabel(score: number): string {
  if (score >= 70) return "AI-Ready";
  if (score >= 40) return "Needs Work";
  return "At Risk";
}

function CategoryRow({
  label,
  score,
  max,
}: {
  label: string;
  score: number;
  max: number;
}) {
  const pct = max > 0 ? Math.round((score / max) * 100) : 0;
  const textTone = score === max ? "success" : score === 0 ? "critical" : undefined;
  const progressTone = getProgressTone(pct);

  return (
    <BlockStack gap="100">
      <InlineStack align="space-between">
        <Text as="span" variant="bodyMd">
          {label}
        </Text>
        <Text as="span" variant="bodyMd" fontWeight="semibold" tone={textTone}>
          {score}/{max}
        </Text>
      </InlineStack>
      <ProgressBar progress={pct} tone={progressTone} size="small" />
    </BlockStack>
  );
}

export function ScoreCard({ audit }: ScoreCardProps) {
  const tone = getScoreColor(audit.score);
  const label = getScoreLabel(audit.score);

  const criticalGaps = audit.gaps.filter((g) => g.severity === "critical").length;
  const highGaps = audit.gaps.filter((g) => g.severity === "high").length;

  return (
    <BlockStack gap="400">
      {audit.isMock && (
        <Banner tone="warning" title="Mock Mode">
          <Text as="p" variant="bodySm">
            Running with sample data. Add <code>GEMINI_API_KEY</code> to your{" "}
            <code>.env</code> for live AI analysis.
          </Text>
        </Banner>
      )}

      <Card>
        <BlockStack gap="400">
          <InlineStack align="space-between" blockAlign="center">
            <BlockStack gap="100">
              <Text as="h2" variant="headingLg">
                AI Visibility Score
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                UCP 2026-01-11 • {new Date(audit.analyzedAt).toLocaleDateString()}
              </Text>
            </BlockStack>
            <Badge tone={tone} size="large">
              {label}
            </Badge>
          </InlineStack>

          <Box
            background={
              tone === "success"
                ? "bg-fill-success"
                : tone === "attention"
                  ? "bg-fill-caution"
                  : "bg-fill-critical"
            }
            borderRadius="200"
            padding="600"
          >
            <InlineStack align="center">
              <BlockStack gap="100" inlineAlign="center">
                <Text
                  as="p"
                  variant="heading3xl"
                  fontWeight="bold"
                  tone="inherit"
                >
                  {audit.score}
                  <Text as="span" variant="headingLg" tone="inherit">
                    /100
                  </Text>
                </Text>
                <Text as="p" variant="bodyMd" tone="inherit">
                  {label}
                </Text>
              </BlockStack>
            </InlineStack>
          </Box>

          <InlineStack gap="400" wrap>
            <Box
              background="bg-fill-secondary"
              borderRadius="150"
              padding="300"
              minWidth="120px"
            >
              <BlockStack gap="050" inlineAlign="center">
                <Text as="p" variant="headingLg" tone="critical" fontWeight="bold">
                  {criticalGaps}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Critical Gaps
                </Text>
              </BlockStack>
            </Box>
            <Box
              background="bg-fill-secondary"
              borderRadius="150"
              padding="300"
              minWidth="120px"
            >
              <BlockStack gap="050" inlineAlign="center">
                <Text as="p" variant="headingLg" tone="subdued" fontWeight="bold">
                  {highGaps}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  High Gaps
                </Text>
              </BlockStack>
            </Box>
            <Box
              background="bg-fill-secondary"
              borderRadius="150"
              padding="300"
              minWidth="120px"
            >
              <BlockStack gap="050" inlineAlign="center">
                <Text
                  as="p"
                  variant="headingLg"
                  fontWeight="bold"
                  tone={audit.ucpManifestFound ? "success" : "critical"}
                >
                  {audit.ucpManifestFound ? "✓" : "✗"}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  UCP Manifest
                </Text>
              </BlockStack>
            </Box>
            <Box
              background="bg-fill-secondary"
              borderRadius="150"
              padding="300"
              minWidth="120px"
            >
              <BlockStack gap="050" inlineAlign="center">
                <Text
                  as="p"
                  variant="headingLg"
                  fontWeight="bold"
                  tone={audit.llmsTxtFound ? "success" : "critical"}
                >
                  {audit.llmsTxtFound ? "✓" : "✗"}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  llms.txt
                </Text>
              </BlockStack>
            </Box>
          </InlineStack>

          <Divider />

          <BlockStack gap="300">
            <Text as="h3" variant="headingMd">
              Score Breakdown
            </Text>
            <CategoryRow
              label="Structured Data"
              {...audit.scoreBreakdown.structuredData}
            />
            <CategoryRow
              label="Product Identifiers"
              {...audit.scoreBreakdown.productIdentifiers}
            />
            <CategoryRow
              label="AI Semantic Context"
              {...audit.scoreBreakdown.aiSemantics}
            />
            <CategoryRow label="Shipping" {...audit.scoreBreakdown.shipping} />
            <CategoryRow label="Returns" {...audit.scoreBreakdown.returns} />
            <CategoryRow
              label="UCP Infrastructure"
              {...audit.scoreBreakdown.ucpInfrastructure}
            />
          </BlockStack>

          {audit.geminiAnalysis && (
            <>
              <Divider />
              <BlockStack gap="200">
                <Text as="h3" variant="headingMd">
                  Gemini Analysis
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  {audit.geminiAnalysis}
                </Text>
              </BlockStack>
            </>
          )}
        </BlockStack>
      </Card>
    </BlockStack>
  );
}
