import {
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Box,
  ProgressBar,
  Divider,
} from "@shopify/polaris";
import type { SimGymResult, PersonaResult, ScenarioDecision } from "../lib/types";

interface SimGymTableProps {
  simgym: SimGymResult;
}

const DECISION_TONE = {
  READY: "success",
  PARTIAL: "warning",
  BLOCKED: "critical",
} as const;

const DECISION_ICON = {
  READY: "✓",
  PARTIAL: "◐",
  BLOCKED: "✗",
} as const;

const SCENARIO_DESCRIPTIONS: Record<string, string> = {
  Discovery: "Can AI agents find and identify this product across platforms?",
  Recommendation: "Is there enough data for AI to confidently recommend this product?",
  Transaction: "Can AI agents complete the purchase on behalf of a customer?",
  "Post-Purchase": "Can AI agents handle returns, support, and follow-up?",
};

function ScenarioCard({ scenario }: { scenario: PersonaResult }) {
  const decision = scenario.decision as ScenarioDecision;
  const tone = DECISION_TONE[decision] ?? "critical";
  const icon = DECISION_ICON[decision] ?? "?";
  const confidencePct = Math.round(scenario.confidence * 100);

  return (
    <Box
      background="bg-fill-secondary"
      borderRadius="200"
      padding="400"
      borderWidth="025"
      borderColor={
        decision === "READY"
          ? "border-success"
          : decision === "PARTIAL"
            ? "border-caution"
            : "border-critical"
      }
    >
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="start" wrap={false}>
          <BlockStack gap="100">
            <Text as="h3" variant="headingSm" fontWeight="bold">
              {scenario.persona}
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              {SCENARIO_DESCRIPTIONS[scenario.persona] ?? scenario.query}
            </Text>
          </BlockStack>
          <Badge tone={tone} size="large">
            {`${icon} ${decision}`}
          </Badge>
        </InlineStack>

        <Text as="p" variant="bodyMd">
          {scenario.reason}
        </Text>

        {scenario.missingFields.length > 0 && (
          <BlockStack gap="100">
            <Text as="p" variant="bodySm" fontWeight="semibold" tone="critical">
              Missing:
            </Text>
            <InlineStack gap="150" wrap>
              {scenario.missingFields.map((field) => (
                <Badge key={field} tone="critical" size="small">
                  {field}
                </Badge>
              ))}
            </InlineStack>
          </BlockStack>
        )}

        <BlockStack gap="050">
          <InlineStack align="space-between">
            <Text as="p" variant="bodySm" tone="subdued">
              Agent Confidence
            </Text>
            <Text as="p" variant="bodySm" fontWeight="semibold">
              {`${confidencePct}%`}
            </Text>
          </InlineStack>
          <ProgressBar
            progress={confidencePct}
            tone={confidencePct >= 50 ? "success" : "critical"}
            size="small"
          />
        </BlockStack>
      </BlockStack>
    </Box>
  );
}

export function SimGymTable({ simgym }: SimGymTableProps) {
  const readyCount = simgym.personas.filter((p) => p.decision === "READY").length;
  const partialCount = simgym.personas.filter((p) => p.decision === "PARTIAL").length;
  const blockedCount = simgym.personas.filter((p) => p.decision === "BLOCKED").length;

  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h2" variant="headingMd">
            AI Agent Readiness — 4 Purchase Scenarios
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            Tests whether AI shopping agents can complete each stage of a purchase with your product data
          </Text>
        </BlockStack>

        <Box
          background="bg-fill-secondary"
          borderRadius="200"
          padding="400"
        >
          <InlineStack align="space-between" blockAlign="center" wrap>
            <BlockStack gap="050" inlineAlign="center">
              <Text as="p" variant="heading2xl" fontWeight="bold" tone="success">
                {simgym.overallReadiness}
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                Readiness / 100
              </Text>
            </BlockStack>
            <Divider />
            <InlineStack gap="400">
              <BlockStack gap="050" inlineAlign="center">
                <Text as="p" variant="headingLg" tone="success" fontWeight="bold">
                  {readyCount}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Ready
                </Text>
              </BlockStack>
              <BlockStack gap="050" inlineAlign="center">
                <Text as="p" variant="headingLg" tone="subdued" fontWeight="bold">
                  {partialCount}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Partial
                </Text>
              </BlockStack>
              <BlockStack gap="050" inlineAlign="center">
                <Text as="p" variant="headingLg" tone="critical" fontWeight="bold">
                  {blockedCount}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Blocked
                </Text>
              </BlockStack>
            </InlineStack>
          </InlineStack>
        </Box>

        <BlockStack gap="300">
          {simgym.personas.map((scenario) => (
            <ScenarioCard key={scenario.persona} scenario={scenario} />
          ))}
        </BlockStack>

        {simgym.isMock && (
          <Text as="p" variant="bodySm" tone="subdued">
            Results are mock data. Add GEMINI_API_KEY for live scenario testing.
          </Text>
        )}
      </BlockStack>
    </Card>
  );
}
