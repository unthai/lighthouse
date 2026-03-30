import { useFetcher } from "@remix-run/react";
import { useState, useCallback } from "react";
import {
  Card,
  Banner,
  Badge,
  Button,
  TextField,
  BlockStack,
  InlineStack,
  Box,
  Text,
  Spinner,
  Divider,
} from "@shopify/polaris";
import type { UcpGap, MetafieldSuggestion } from "../lib/types";

interface AutofillPanelProps {
  productId: string;
  gaps: UcpGap[];
}

type AutofillResponse = {
  success: boolean;
  suggestions?: MetafieldSuggestion[];
  message?: string;
  error?: string;
};

type MutationResponse = {
  success: boolean;
  error?: string;
  userErrors?: Array<{ field?: string[]; message: string }>;
};

function getConfidenceBadge(confidence: number): { label: string; tone: "success" | "attention" | "critical" } {
  if (confidence >= 0.8) return { label: "High confidence", tone: "success" };
  if (confidence >= 0.5) return { label: "Medium confidence", tone: "attention" };
  return { label: "Low confidence", tone: "critical" };
}

function fieldDisplayName(field: string): string {
  const names: Record<string, string> = {
    "ucp:useCaseContext": "Use Case Context",
    "ucp:careInstructions": "Care Instructions",
    "ucp:fitGuidance": "Fit Guidance",
    "ucp:temperatureRange": "Temperature Range",
    "ucp:sustainability": "Sustainability",
  };
  return names[field] ?? field;
}

interface SuggestionCardProps {
  suggestion: MetafieldSuggestion;
  productId: string;
  applied: boolean;
  onApplied: () => void;
  onRejected: () => void;
}

function SuggestionCard({ suggestion, productId, applied, onApplied, onRejected }: SuggestionCardProps) {
  const applyFetcher = useFetcher<MutationResponse>();
  const [editing, setEditing] = useState(false);
  const [editedValue, setEditedValue] = useState(suggestion.suggestedValue);
  const [rejected, setRejected] = useState(false);

  const isApplying = applyFetcher.state !== "idle";
  const applySuccess = applyFetcher.data?.success === true;
  const applyError = applyFetcher.data?.success === false
    ? applyFetcher.data.error || applyFetcher.data.userErrors?.map((e) => e.message).join(", ")
    : null;

  const handleApply = useCallback(
    (value: string) => {
      // Rebuild mutation with possibly edited value
      const escapedValue = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
      const mutation = `mutation {
  productUpdate(input: {
    id: "${suggestion.field === suggestion.field ? productId : productId}",
    metafields: [{
      namespace: "${suggestion.namespace}",
      key: "${suggestion.key}",
      type: "${suggestion.type}",
      value: "${escapedValue}"
    }]
  }) {
    product { id }
    userErrors { field message }
  }
}`;
      applyFetcher.submit(
        { mutation, productId },
        { method: "POST", action: "/api/apply-mutation", encType: "application/json" },
      );
      setEditing(false);
    },
    [applyFetcher, productId, suggestion],
  );

  // Notify parent on successful apply
  if (applySuccess && !applied) {
    onApplied();
  }

  if (rejected) {
    return null;
  }

  const confidenceBadge = getConfidenceBadge(suggestion.confidence);

  return (
    <Box
      background="bg-surface"
      borderColor="border"
      borderWidth="025"
      borderRadius="200"
      padding="400"
    >
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="center">
          <InlineStack gap="200" blockAlign="center">
            <Text as="h3" variant="headingMd">
              {fieldDisplayName(suggestion.field)}
            </Text>
            <Badge tone="info">{suggestion.field}</Badge>
          </InlineStack>
          <InlineStack gap="200" blockAlign="center">
            <Badge tone={confidenceBadge.tone}>{confidenceBadge.label}</Badge>
            {(applied || applySuccess) && <Badge tone="success">Applied</Badge>}
          </InlineStack>
        </InlineStack>

        {editing ? (
          <BlockStack gap="200">
            <TextField
              label="Edit suggestion"
              labelHidden
              value={editedValue}
              onChange={setEditedValue}
              multiline={4}
              autoComplete="off"
            />
            <InlineStack gap="200">
              <Button
                variant="primary"
                onClick={() => handleApply(editedValue)}
                loading={isApplying}
              >
                Apply Edited
              </Button>
              <Button onClick={() => { setEditing(false); setEditedValue(suggestion.suggestedValue); }}>
                Cancel
              </Button>
            </InlineStack>
          </BlockStack>
        ) : (
          <Box
            background="bg-fill-secondary"
            borderRadius="150"
            padding="300"
          >
            <Text as="p" variant="bodyMd">
              {suggestion.suggestedValue}
            </Text>
          </Box>
        )}

        {applyError && (
          <Banner tone="critical" title="Apply failed">
            <Text as="p" variant="bodySm">{applyError}</Text>
          </Banner>
        )}

        {!applied && !applySuccess && !editing && (
          <InlineStack gap="200">
            <Button
              variant="primary"
              onClick={() => handleApply(suggestion.suggestedValue)}
              loading={isApplying}
            >
              Accept & Apply
            </Button>
            <Button onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button
              tone="critical"
              variant="plain"
              onClick={() => {
                setRejected(true);
                onRejected();
              }}
            >
              Reject
            </Button>
          </InlineStack>
        )}
      </BlockStack>
    </Box>
  );
}

export function AutofillPanel({ productId, gaps }: AutofillPanelProps) {
  const fetcher = useFetcher<AutofillResponse>();
  const [appliedFields, setAppliedFields] = useState<Set<string>>(new Set());
  const [rejectedCount, setRejectedCount] = useState(0);

  const isLoading = fetcher.state !== "idle";
  const suggestions = fetcher.data?.suggestions ?? [];
  const hasResults = fetcher.data?.success === true;
  const errorMessage = fetcher.data?.success === false ? fetcher.data.error : null;
  const infoMessage = fetcher.data?.message;

  const handleGenerate = useCallback(() => {
    fetcher.submit(
      { productId },
      { method: "POST", action: "/api/autofill", encType: "application/json" },
    );
  }, [fetcher, productId]);

  const handleApplied = useCallback((field: string) => {
    setAppliedFields((prev) => new Set([...prev, field]));
  }, []);

  const handleRejected = useCallback(() => {
    setRejectedCount((prev) => prev + 1);
  }, []);

  const visibleSuggestions = suggestions.filter((s) => !appliedFields.has(s.field) || true);
  const totalSuggestions = suggestions.length;
  const appliedCount = appliedFields.size;

  return (
    <Card>
      <BlockStack gap="400">
        <InlineStack align="space-between" blockAlign="center">
          <BlockStack gap="100">
            <Text as="h2" variant="headingMd">
              AI Metafield Autofill
            </Text>
            <Text as="p" variant="bodySm" tone="subdued">
              Generate product-specific UCP metafield values with Gemini
            </Text>
          </BlockStack>
          {!hasResults && (
            <Button
              variant="primary"
              onClick={handleGenerate}
              loading={isLoading}
              disabled={isLoading}
            >
              Generate AI Suggestions
            </Button>
          )}
        </InlineStack>

        {isLoading && (
          <Box padding="400">
            <BlockStack gap="200" inlineAlign="center">
              <Spinner size="large" />
              <Text as="p" variant="bodyMd" tone="subdued">
                Generating suggestions with Gemini...
              </Text>
            </BlockStack>
          </Box>
        )}

        {errorMessage && (
          <Banner tone="critical" title="Autofill Error">
            <Text as="p" variant="bodySm">{errorMessage}</Text>
          </Banner>
        )}

        {infoMessage && suggestions.length === 0 && (
          <Banner tone="info">
            <Text as="p" variant="bodySm">{infoMessage}</Text>
          </Banner>
        )}

        {hasResults && suggestions.length > 0 && (
          <>
            <InlineStack align="space-between" blockAlign="center">
              <Text as="p" variant="bodyMd" fontWeight="semibold">
                {appliedCount} of {totalSuggestions} suggestions applied
              </Text>
              <Button
                variant="plain"
                onClick={handleGenerate}
                disabled={isLoading}
              >
                Regenerate
              </Button>
            </InlineStack>

            <Divider />

            <BlockStack gap="300">
              {visibleSuggestions.map((suggestion) => (
                <SuggestionCard
                  key={suggestion.field}
                  suggestion={suggestion}
                  productId={productId}
                  applied={appliedFields.has(suggestion.field)}
                  onApplied={() => handleApplied(suggestion.field)}
                  onRejected={handleRejected}
                />
              ))}
            </BlockStack>
          </>
        )}

        {hasResults && suggestions.length === 0 && !infoMessage && (
          <Banner tone="success" title="No missing UCP metafields">
            <Text as="p" variant="bodySm">
              All UCP metafields appear to be populated for this product.
            </Text>
          </Banner>
        )}
      </BlockStack>
    </Card>
  );
}
