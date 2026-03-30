import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useNavigate, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Button,
  ProgressBar,
  Banner,
  Badge,
  DataTable,
  EmptyState,
  Spinner,
  Box,
  Select,
} from "@shopify/polaris";
import { useEffect, useState, useCallback, useRef } from "react";
import { authenticate } from "../shopify.server";
import { getUsageStats } from "../lib/usage-tracker.server";

interface CollectionNode {
  id: string;
  title: string;
  productsCount: number;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  // Fetch collections for the "By Collection" mode
  let collections: CollectionNode[] = [];
  try {
    const collectionsResponse = await admin.graphql(`
      query {
        collections(first: 50) {
          edges {
            node {
              id
              title
              productsCount {
                count
              }
            }
          }
        }
      }
    `);
    const collectionsData = (await collectionsResponse.json()) as {
      data: {
        collections: {
          edges: Array<{
            node: {
              id: string;
              title: string;
              productsCount: { count: number };
            };
          }>;
        };
      };
    };
    collections = collectionsData.data.collections.edges.map((edge) => ({
      id: edge.node.id,
      title: edge.node.title,
      productsCount: edge.node.productsCount.count,
    }));
  } catch {
    // Collections fetch failed — non-critical, proceed without them
    collections = [];
  }

  const usageStats = getUsageStats();
  return json({ collections, usageStats });
};

interface BatchItem {
  id: string;
  productId: string;
  productTitle: string;
  score: number | null;
  status: string;
  errorMessage: string | null;
}

interface BatchData {
  id: string;
  status: string;
  totalProducts: number;
  completedProducts: number;
  failedProducts: number;
  averageScore: number | null;
  createdAt: string;
  updatedAt: string;
  items: BatchItem[];
}

function getScoreBadgeTone(score: number): "success" | "attention" | "critical" {
  if (score >= 70) return "success";
  if (score >= 40) return "attention";
  return "critical";
}

type AuditMode = "all" | "collection" | "unscored";

export default function BatchAuditPage() {
  const { collections, usageStats } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const startFetcher = useFetcher<{
    success: boolean;
    batchId?: string;
    totalProducts?: number;
    error?: string;
  }>();

  const statusFetcher = useFetcher<{
    success: boolean;
    batch?: BatchData;
    error?: string;
  }>();

  const fixFetcher = useFetcher<{
    success: boolean;
    applied?: number;
    failed?: number;
    errors?: string[];
    error?: string;
  }>();

  const [batchId, setBatchId] = useState<string | null>(null);
  const [batch, setBatch] = useState<BatchData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Audit mode state
  const [auditMode, setAuditMode] = useState<AuditMode>("all");
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("");

  // Handle batch start response
  useEffect(() => {
    if (startFetcher.state === "idle" && startFetcher.data) {
      if (startFetcher.data.success && startFetcher.data.batchId) {
        setBatchId(startFetcher.data.batchId);
        setError(null);
      } else {
        setError(startFetcher.data.error ?? "Failed to start batch audit");
      }
    }
  }, [startFetcher.state, startFetcher.data]);

  // Handle status poll response
  useEffect(() => {
    if (statusFetcher.state === "idle" && statusFetcher.data) {
      if (statusFetcher.data.success && statusFetcher.data.batch) {
        setBatch(statusFetcher.data.batch);
      }
    }
  }, [statusFetcher.state, statusFetcher.data]);

  // Poll for batch status
  useEffect(() => {
    if (!batchId) return;

    // Initial fetch
    statusFetcher.load(`/api/batch-audit/${batchId}`);

    // Poll every 3 seconds
    intervalRef.current = setInterval(() => {
      statusFetcher.load(`/api/batch-audit/${batchId}`);
    }, 3000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [batchId]);

  // Stop polling when batch is done
  useEffect(() => {
    if (batch && (batch.status === "COMPLETED" || batch.status === "FAILED")) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [batch?.status]);

  const handleStartBatch = useCallback(() => {
    setError(null);
    setBatch(null);
    setBatchId(null);

    let payload:
      | { all: true; unscoredOnly?: boolean }
      | { collectionId: string }
      | { all: true };

    switch (auditMode) {
      case "collection":
        if (!selectedCollectionId) {
          setError("Please select a collection first.");
          return;
        }
        payload = { collectionId: selectedCollectionId };
        break;
      case "unscored":
        payload = { all: true, unscoredOnly: true };
        break;
      case "all":
      default:
        payload = { all: true };
        break;
    }

    startFetcher.submit(JSON.stringify(payload), {
      method: "POST",
      action: "/api/batch-audit",
      encType: "application/json",
    });
  }, [startFetcher, auditMode, selectedCollectionId]);

  const handleBatchFix = useCallback(() => {
    if (!batch) return;
    const completedProductIds = batch.items
      .filter((item) => item.status === "COMPLETED")
      .map((item) => item.productId);

    if (completedProductIds.length === 0) {
      setError("No completed audits to apply fixes for.");
      return;
    }

    fixFetcher.submit(
      JSON.stringify({ productIds: completedProductIds }),
      {
        method: "POST",
        action: "/api/batch-fix",
        encType: "application/json",
      },
    );
  }, [fixFetcher, batch]);

  const isStarting = startFetcher.state !== "idle";
  const isRunning = batch?.status === "RUNNING" || batch?.status === "PENDING";
  const isCompleted = batch?.status === "COMPLETED";
  const isFailed = batch?.status === "FAILED";
  const progress =
    batch && batch.totalProducts > 0
      ? Math.round(
          ((batch.completedProducts + batch.failedProducts) /
            batch.totalProducts) *
            100,
        )
      : 0;

  const isFixing = fixFetcher.state !== "idle";
  const fixData = fixFetcher.data;

  // Audit mode options
  const auditModeOptions = [
    { label: "All Products", value: "all" },
    { label: "By Collection", value: "collection" },
    { label: "Unscored Products Only", value: "unscored" },
  ];

  const collectionOptions = [
    { label: "Select a collection...", value: "" },
    ...collections.map((c) => ({
      label: `${c.title} (${c.productsCount} products)`,
      value: c.id,
    })),
  ];

  // Build DataTable rows sorted by score (lowest first, nulls last)
  const sortedItems = batch
    ? [...batch.items].sort((a, b) => {
        if (a.score === null && b.score === null) return 0;
        if (a.score === null) return 1;
        if (b.score === null) return -1;
        return a.score - b.score;
      })
    : [];

  const tableRows = sortedItems.map((item) => {
    const shortId = item.productId.replace("gid://shopify/Product/", "#");
    return [
      shortId,
      item.productTitle || "---",
      item.score !== null ? String(item.score) : "---",
      item.status,
      item.errorMessage ?? "",
    ];
  });

  const completedCount = batch
    ? batch.items.filter((i) => i.status === "COMPLETED").length
    : 0;

  return (
    <Page
      title="Batch Audit"
      subtitle="Audit all products in your store at once"
      backAction={{ content: "Dashboard", url: "/app" }}
    >
      <Layout>
        {/* API Usage Quota */}
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  Daily API Quota (Gemini Flash — Free Tier)
                </Text>
                <Badge tone={usageStats.percentUsed >= 90 ? "critical" : usageStats.percentUsed >= 70 ? "warning" : "success"}>
                  {`${usageStats.productsRemaining} products left today`}
                </Badge>
              </InlineStack>
              <ProgressBar
                progress={usageStats.percentUsed}
                tone={usageStats.percentUsed >= 90 ? "critical" : "success"}
                size="small"
              />
              <InlineStack align="space-between">
                <Text as="p" variant="bodySm" tone="subdued">
                  {`${usageStats.used} / ${usageStats.limit} API calls used (${usageStats.percentUsed}%)`}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Resets at midnight UTC
                </Text>
              </InlineStack>
              {usageStats.productsRemaining === 0 && (
                <Banner tone="critical">
                  <Text as="p" variant="bodySm">
                    Daily quota exhausted. Batch audits will use deterministic-only scoring (no AI analysis) until the quota resets at midnight UTC.
                  </Text>
                </Banner>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        {error && (
          <Layout.Section>
            <Banner tone="critical" title="Error">
              <Text as="p" variant="bodyMd">
                {error}
              </Text>
            </Banner>
          </Layout.Section>
        )}

        {/* Start section */}
        {!batchId && !isStarting && (
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Store-Wide AI Visibility Audit
                </Text>
                <Text as="p" variant="bodyMd">
                  Run a UCP audit on your products. Products are analyzed 3 at a
                  time. Results include per-product scores, gaps, and a
                  store-wide average.
                </Text>

                <Select
                  label="Audit mode"
                  options={auditModeOptions}
                  value={auditMode}
                  onChange={(val) => setAuditMode(val as AuditMode)}
                />

                {auditMode === "collection" && (
                  <Select
                    label="Collection"
                    options={collectionOptions}
                    value={selectedCollectionId}
                    onChange={setSelectedCollectionId}
                    helpText={
                      collections.length === 0
                        ? "No collections found in your store."
                        : undefined
                    }
                  />
                )}

                {auditMode === "unscored" && (
                  <Banner tone="info">
                    <Text as="p" variant="bodySm">
                      Only products that have not been audited yet will be
                      included. Products with existing audit results will be
                      skipped.
                    </Text>
                  </Banner>
                )}

                <Button
                  variant="primary"
                  onClick={handleStartBatch}
                  disabled={
                    auditMode === "collection" && !selectedCollectionId
                  }
                >
                  {auditMode === "all"
                    ? "Audit All Products"
                    : auditMode === "collection"
                      ? "Audit Collection"
                      : "Audit Unscored Products"}
                </Button>
              </BlockStack>
            </Card>
          </Layout.Section>
        )}

        {/* Starting spinner */}
        {isStarting && !batchId && (
          <Layout.Section>
            <Card>
              <BlockStack gap="400" inlineAlign="center">
                <Spinner size="large" />
                <Text as="p" variant="bodyMd">
                  Fetching product list and creating batch...
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        )}

        {/* Progress section */}
        {batchId && (isRunning || (!batch && !isFailed)) && (
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingMd">
                    Batch Audit in Progress
                  </Text>
                  <Badge tone="attention">Running</Badge>
                </InlineStack>
                <ProgressBar progress={progress} size="medium" />
                <Text as="p" variant="bodySm" tone="subdued">
                  {batch
                    ? `${batch.completedProducts + batch.failedProducts} / ${batch.totalProducts} products processed (${batch.failedProducts} failed)`
                    : "Starting..."}
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        )}

        {/* Failed */}
        {isFailed && (
          <Layout.Section>
            <Banner tone="critical" title="Batch Audit Failed">
              <Text as="p" variant="bodyMd">
                The batch audit encountered an error. You can try again.
              </Text>
              <Button onClick={handleStartBatch}>Retry</Button>
            </Banner>
          </Layout.Section>
        )}

        {/* Completed — score card */}
        {isCompleted && batch && (
          <>
            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text as="h2" variant="headingLg">
                      Store-Wide Results
                    </Text>
                    <Badge tone="success">Completed</Badge>
                  </InlineStack>

                  <Box
                    background={
                      batch.averageScore !== null && batch.averageScore >= 70
                        ? "bg-fill-success"
                        : batch.averageScore !== null && batch.averageScore >= 40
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
                          {batch.averageScore !== null
                            ? Math.round(batch.averageScore)
                            : "N/A"}
                          <Text as="span" variant="headingLg" tone="inherit">
                            /100
                          </Text>
                        </Text>
                        <Text as="p" variant="bodyMd" tone="inherit">
                          Average AI Visibility Score
                        </Text>
                      </BlockStack>
                    </InlineStack>
                  </Box>

                  <InlineStack gap="400">
                    <Box
                      background="bg-fill-secondary"
                      borderRadius="150"
                      padding="300"
                      minWidth="120px"
                    >
                      <BlockStack gap="050" inlineAlign="center">
                        <Text as="p" variant="headingLg" fontWeight="bold">
                          {batch.totalProducts}
                        </Text>
                        <Text as="p" variant="bodySm" tone="subdued">
                          Total Products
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
                          tone="success"
                        >
                          {batch.completedProducts}
                        </Text>
                        <Text as="p" variant="bodySm" tone="subdued">
                          Completed
                        </Text>
                      </BlockStack>
                    </Box>
                    {batch.failedProducts > 0 && (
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
                            tone="critical"
                          >
                            {batch.failedProducts}
                          </Text>
                          <Text as="p" variant="bodySm" tone="subdued">
                            Failed
                          </Text>
                        </BlockStack>
                      </Box>
                    )}
                  </InlineStack>

                  <Button onClick={handleStartBatch}>Run Again</Button>
                </BlockStack>
              </Card>
            </Layout.Section>

            {/* Product results table */}
            <Layout.Section>
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Product Scores (Lowest First)
                  </Text>
                  <DataTable
                    columnContentTypes={[
                      "text",
                      "text",
                      "numeric",
                      "text",
                      "text",
                    ]}
                    headings={[
                      "Product ID",
                      "Title",
                      "Score",
                      "Status",
                      "Error",
                    ]}
                    rows={tableRows}
                  />
                </BlockStack>
              </Card>
            </Layout.Section>

            {/* Batch Apply Fixes */}
            <Layout.Section>
              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Batch Apply Fixes
                  </Text>

                  <Banner tone="warning">
                    <Text as="p" variant="bodySm">
                      This will apply all suggested UCP metafield fixes across{" "}
                      {completedCount} products. Review individual products
                      first for best results.
                    </Text>
                  </Banner>

                  {fixData && fixData.success && (
                    <Banner tone="success" title="Batch Fix Complete">
                      <Text as="p" variant="bodyMd">
                        Applied {fixData.applied} fixes across your products.
                        {fixData.failed && fixData.failed > 0
                          ? ` ${fixData.failed} mutations failed.`
                          : ""}{" "}
                        Re-run batch audit to see updated scores.
                      </Text>
                      {fixData.errors && fixData.errors.length > 0 && (
                        <BlockStack gap="100">
                          {fixData.errors.slice(0, 5).map((err, i) => (
                            <Text key={i} as="p" variant="bodySm" tone="critical">
                              {err}
                            </Text>
                          ))}
                          {fixData.errors.length > 5 && (
                            <Text as="p" variant="bodySm" tone="subdued">
                              ...and {fixData.errors.length - 5} more errors
                            </Text>
                          )}
                        </BlockStack>
                      )}
                    </Banner>
                  )}

                  {fixData && !fixData.success && (
                    <Banner tone="critical" title="Batch Fix Failed">
                      <Text as="p" variant="bodyMd">
                        {fixData.error ?? "An error occurred while applying fixes."}
                      </Text>
                    </Banner>
                  )}

                  {isFixing && (
                    <InlineStack gap="300" blockAlign="center">
                      <Spinner size="small" />
                      <Text as="p" variant="bodyMd">
                        Applying fixes to {completedCount} products...
                      </Text>
                    </InlineStack>
                  )}

                  <Button
                    onClick={handleBatchFix}
                    disabled={isFixing || completedCount === 0}
                    loading={isFixing}
                  >
                    {`Apply Fixes to ${completedCount} Products`}
                  </Button>
                </BlockStack>
              </Card>
            </Layout.Section>
          </>
        )}
      </Layout>
    </Page>
  );
}
