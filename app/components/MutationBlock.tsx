import {
  Card,
  Text,
  BlockStack,
  Box,
  Button,
  InlineStack,
  Banner,
} from "@shopify/polaris";
import { useState } from "react";
import { useFetcher } from "@remix-run/react";

interface MutationBlockProps {
  mutations: string[];
  productId: string;
}

type ApplyMutationResponse = {
  success: boolean;
  error?: string;
  userErrors?: Array<{ field?: string[]; message: string }>;
};

function SingleMutation({
  mutation,
  index,
  productId,
}: {
  mutation: string;
  index: number;
  productId: string;
}) {
  const [copied, setCopied] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [applied, setApplied] = useState(false);
  const fetcher = useFetcher<ApplyMutationResponse>();

  const isSubmitting = fetcher.state !== "idle";
  const fetcherData = fetcher.data;

  // Detect success after submission completes
  if (fetcherData?.success && !applied) {
    setApplied(true);
    setShowConfirm(false);
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(mutation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = () => {
    fetcher.submit(
      { mutation: code, productId },
      {
        method: "POST",
        action: "/api/apply-mutation",
        encType: "application/json",
      },
    );
  };

  // Extract the comment line as title if present
  const lines = mutation.split("\n");
  const titleLine = lines[0].startsWith("#")
    ? lines[0].replace(/^#\s*/, "")
    : `Fix #${index + 1}`;
  const code = lines[0].startsWith("#") ? lines.slice(1).join("\n") : mutation;

  return (
    <BlockStack gap="200">
      <InlineStack align="space-between" blockAlign="center">
        <Text as="h3" variant="headingSm">
          {titleLine}
        </Text>
        <InlineStack gap="200">
          {!applied && (
            <Button
              variant="primary"
              size="slim"
              onClick={() => setShowConfirm(true)}
              disabled={showConfirm || isSubmitting}
              loading={isSubmitting}
            >
              Apply Fix
            </Button>
          )}
          {applied && (
            <InlineStack gap="100" blockAlign="center">
              <span style={{ color: "#008060", fontWeight: 600, fontSize: 13 }}>
                Applied!
              </span>
            </InlineStack>
          )}
          <Button
            variant="plain"
            size="slim"
            onClick={handleCopy}
          >
            {copied ? "Copied!" : "Copy"}
          </Button>
        </InlineStack>
      </InlineStack>

      <Box
        background="bg-fill-inverse"
        borderRadius="150"
        padding="300"
        overflowX="hidden"
      >
        <pre
          style={{
            margin: 0,
            fontFamily: "monospace",
            fontSize: "12px",
            color: "#e2e8f0",
            whiteSpace: "pre-wrap",
            wordBreak: "break-all",
            overflowX: "auto",
          }}
        >
          {code.trim()}
        </pre>
      </Box>

      {showConfirm && !applied && (
        <Banner tone="warning">
          <BlockStack gap="200">
            <Text as="p" variant="bodySm">
              This will modify your product data. Review the mutation above
              before applying.
            </Text>
            <InlineStack gap="200">
              <Button
                variant="primary"
                size="slim"
                onClick={handleApply}
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                Confirm Apply
              </Button>
              <Button
                variant="plain"
                size="slim"
                onClick={() => setShowConfirm(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            </InlineStack>
          </BlockStack>
        </Banner>
      )}

      {fetcherData && !fetcherData.success && (
        <Banner tone="critical" title="Mutation Failed">
          <BlockStack gap="100">
            {fetcherData.error && (
              <Text as="p" variant="bodySm">
                {fetcherData.error}
              </Text>
            )}
            {fetcherData.userErrors?.map((ue, i) => (
              <Text as="p" variant="bodySm" key={i}>
                {ue.field ? `${ue.field.join(".")}: ` : ""}
                {ue.message}
              </Text>
            ))}
          </BlockStack>
        </Banner>
      )}
    </BlockStack>
  );
}

export function MutationBlock({ mutations, productId }: MutationBlockProps) {
  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h2" variant="headingMd">
            Top GraphQL Fixes
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            Run these in Shopify Admin or click "Apply Fix" to execute directly
          </Text>
        </BlockStack>

        <Banner tone="info">
          <Text as="p" variant="bodySm">
            These mutations update your product metafields to satisfy UCP 2026-01-11
            requirements. Always test on a staging product first.
          </Text>
        </Banner>

        <BlockStack gap="500">
          {mutations.map((mutation, i) => (
            <SingleMutation
              key={i}
              mutation={mutation}
              index={i}
              productId={productId}
            />
          ))}
        </BlockStack>
      </BlockStack>
    </Card>
  );
}
