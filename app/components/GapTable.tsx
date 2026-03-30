import {
  Card,
  DataTable,
  Badge,
  Text,
  BlockStack,
  Box,
  InlineStack,
  Collapsible,
  Button,
} from "@shopify/polaris";
import { useState } from "react";
import type { UcpGap } from "../lib/types";

interface GapTableProps {
  gaps: UcpGap[];
}

const SEVERITY_TONE = {
  critical: "critical",
  high: "warning",
  medium: "attention",
  low: "info",
} as const;

const CATEGORY_COLORS: Record<string, string> = {
  "Structured Data": "#6366f1",
  "Product Identifiers": "#ec4899",
  "AI Semantics": "#0ea5e9",
  Shipping: "#f59e0b",
  Returns: "#ef4444",
  "UCP Infrastructure": "#8b5cf6",
};

function GapRow({ gap }: { gap: UcpGap }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Box borderBlockEndWidth="025" borderColor="border">
      <Box padding="300">
        <BlockStack gap="200">
          <InlineStack align="space-between" blockAlign="center" wrap={false}>
            <InlineStack gap="200" blockAlign="center" wrap={false}>
              <Badge tone={SEVERITY_TONE[gap.severity]}>
                {gap.severity.toUpperCase()}
              </Badge>
              <Text as="span" variant="bodyMd" fontWeight="semibold">
                {gap.field}
              </Text>
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <Text as="span" variant="bodySm" tone="critical" fontWeight="bold">
                -{gap.pointsLost} pts
              </Text>
              <Button
                variant="plain"
                size="slim"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? "Hide" : "Details"}
              </Button>
            </InlineStack>
          </InlineStack>

          <Text as="p" variant="bodySm" tone="subdued">
            {gap.category}
          </Text>
        </BlockStack>

        <Collapsible open={expanded} id={`gap-${gap.category}-${gap.field}`}>
          <Box paddingBlockStart="300">
            <BlockStack gap="200">
              <Text as="p" variant="bodyMd">
                {gap.description}
              </Text>
              <Box
                background="bg-fill-info-secondary"
                borderRadius="100"
                padding="200"
                borderWidth="025"
                borderColor="border-info"
              >
                <BlockStack gap="100">
                  <Text as="p" variant="bodySm" fontWeight="semibold">
                    Suggested Fix:
                  </Text>
                  <Text as="p" variant="bodySm">
                    {gap.suggestedValue}
                  </Text>
                </BlockStack>
              </Box>
            </BlockStack>
          </Box>
        </Collapsible>
      </Box>
    </Box>
  );
}

export function GapTable({ gaps }: GapTableProps) {
  const sorted = [...gaps].sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return order[a.severity] - order[b.severity];
  });

  const byCategory = sorted.reduce<Record<string, UcpGap[]>>((acc, gap) => {
    if (!acc[gap.category]) acc[gap.category] = [];
    acc[gap.category].push(gap);
    return acc;
  }, {});

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between">
          <Text as="h2" variant="headingMd">
            Compliance Gaps
          </Text>
          <Badge tone="critical">{`${gaps.length} found`}</Badge>
        </InlineStack>

        {/* Summary row */}
        <InlineStack gap="200" wrap>
          {(["critical", "high", "medium", "low"] as const).map((sev) => {
            const count = gaps.filter((g) => g.severity === sev).length;
            if (!count) return null;
            return (
              <Badge key={sev} tone={SEVERITY_TONE[sev]}>
                {`${count} ${sev}`}
              </Badge>
            );
          })}
        </InlineStack>

        {/* Gaps by category */}
        {Object.entries(byCategory).map(([category, categoryGaps]) => (
          <BlockStack key={category} gap="0">
            <Box
              paddingBlock="200"
              paddingInline="300"
              background="bg-fill-secondary"
            >
              <InlineStack gap="200" blockAlign="center">
                <Box
                  background="bg-fill"
                  borderRadius="full"
                  minWidth="10px"
                  minHeight="10px"
                />
                <Text as="h3" variant="headingSm">
                  {category}
                </Text>
                <Text as="span" variant="bodySm" tone="subdued">
                  ({categoryGaps.length} gap{categoryGaps.length !== 1 ? "s" : ""})
                </Text>
              </InlineStack>
            </Box>
            {categoryGaps.map((gap, index) => (
              <GapRow key={`${gap.category}-${gap.field}-${index}`} gap={gap} />
            ))}
          </BlockStack>
        ))}
      </BlockStack>
    </Card>
  );
}
