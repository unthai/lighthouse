import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useNavigate, useParams, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Button,
  Spinner,
  Banner,
  Box,
  Badge,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import { authenticate } from "../shopify.server";
import { ScoreCard } from "../components/ScoreCard";
import { DualScoreCard } from "../components/DualScoreCard";
import { GtinHealthCard } from "../components/GtinHealthCard";
import { GapTable } from "../components/GapTable";
import { MutationBlock } from "../components/MutationBlock";
import { SimGymTable } from "../components/SimGymTable";
import { AuditDiffBanner } from "../components/AuditDiffBanner";
import { AutofillPanel } from "../components/AutofillPanel";
import { MOCK_AUDIT, MOCK_SIMGYM } from "../lib/mock-data.server";
import prisma from "../db.server";
import { computeAuditDiff } from "../lib/audit-diff";
import type { AuditResult, SimGymResult, AuditDiff, UcpGap, ScoreBreakdown, GtinReport } from "../lib/types";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopDomain = session.shop;
  const isMockMode =
    !process.env.GEMINI_API_KEY || process.env.MOCK_MODE === "true";

  const productId = decodeURIComponent(params.productId ?? "");

  // Fetch the two most recent audits to compute diff after new audit completes
  let previousAudit: AuditResult | null = null;
  try {
    const recentAudits = await prisma.auditResult.findMany({
      where: { shopDomain, productId },
      orderBy: { createdAt: "desc" },
      take: 2,
    });

    // The second-most-recent audit is the "previous" one
    if (recentAudits.length >= 2) {
      const prev = recentAudits[1];
      previousAudit = {
        productId: prev.productId,
        productTitle: prev.productTitle,
        shopDomain: prev.shopDomain,
        score: prev.score,
        scoreBreakdown: JSON.parse(prev.scoreBreakdownJson) as ScoreBreakdown,
        gaps: JSON.parse(prev.gapsJson) as UcpGap[],
        topMutations: JSON.parse(prev.topMutationsJson) as string[],
        ucpManifestFound: prev.ucpManifestFound,
        llmsTxtFound: prev.llmsTxtFound,
        geminiAnalysis: prev.geminiAnalysis ?? undefined,
        analyzedAt: prev.createdAt.toISOString(),
        isMock: false,
      };
    }
  } catch {
    // If DB query fails, skip diff — non-critical
  }

  return json({
    productId,
    isMockMode,
    previousAudit,
  });
};

export default function AuditPage() {
  const { productId, isMockMode, previousAudit } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const fetcher = useFetcher<{
    success: boolean;
    audit?: AuditResult;
    simgym?: SimGymResult;
    gtinReport?: GtinReport;
    error?: string;
  }>();

  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [simgym, setSimgym] = useState<SimGymResult | null>(null);
  const [gtinReport, setGtinReport] = useState<GtinReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<AuditDiff | null>(null);

  useEffect(() => {
    // Trigger the audit on mount
    fetcher.submit(
      { productId },
      { method: "POST", action: "/api/audit", encType: "application/json" }
    );
  }, [productId]);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      setIsLoading(false);
      if (fetcher.data.success && fetcher.data.audit) {
        const currentAudit = fetcher.data.audit;
        setAudit(currentAudit);
        setSimgym(fetcher.data.simgym ?? null);
        setGtinReport(fetcher.data.gtinReport ?? null);

        // Compute diff if we have a previous audit
        if (previousAudit) {
          setDiff(computeAuditDiff(currentAudit, previousAudit as AuditResult));
        }
      } else {
        setError(fetcher.data.error ?? "Audit failed");
      }
    }
  }, [fetcher.state, fetcher.data]);

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/report/${encodeURIComponent(productId)}`);
      if (!response.ok) throw new Error("Failed to generate PDF");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lighthouse-audit-${productIdShort}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: open in same window
      window.location.href = `/api/report/${encodeURIComponent(productId)}`;
    }
  };

  const productIdShort = productId.replace("gid://shopify/Product/", "");

  if (isLoading) {
    return (
      <Page
        title="Running Audit..."
        backAction={{ content: "Dashboard", url: "/app" }}
      >
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400" inlineAlign="center">
                <Spinner size="large" />
                <BlockStack gap="200" inlineAlign="center">
                  <Text as="h2" variant="headingMd">
                    Analyzing Product #{productIdShort}
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    {isMockMode
                      ? "Loading mock audit data..."
                      : "Fetching product data, checking UCP infrastructure, running Gemini analysis and SimGym personas..."}
                  </Text>
                </BlockStack>

                {!isMockMode && (
                  <Box
                    background="bg-fill-secondary"
                    borderRadius="200"
                    padding="400"
                    minWidth="300px"
                  >
                    <BlockStack gap="200">
                      {[
                        "Fetching product metafields & variants",
                        "Checking /.well-known/ucp manifest",
                        "Checking /llms.txt",
                        "Running deterministic UCP scoring",
                        "Analyzing with Gemini 2.5 Pro (vision)",
                        "Simulating 5 AI shopper personas",
                      ].map((step, i) => (
                        <InlineStack key={i} gap="200" blockAlign="center">
                          <Text as="span" variant="bodySm" tone="subdued">
                            {i + 1}.
                          </Text>
                          <Text as="span" variant="bodySm">
                            {step}
                          </Text>
                        </InlineStack>
                      ))}
                    </BlockStack>
                  </Box>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (error) {
    return (
      <Page
        title="Audit Failed"
        backAction={{ content: "Dashboard", url: "/app" }}
      >
        <Layout>
          <Layout.Section>
            <Banner tone="critical" title="Audit Error">
              <Text as="p" variant="bodyMd">
                {error}
              </Text>
              <Button onClick={() => navigate("/app")} variant="primary">
                Back to Dashboard
              </Button>
            </Banner>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  if (!audit) return null;

  return (
    <Page
      fullWidth
      title={audit.productTitle}
      subtitle={`Product ID: ${productIdShort} • ${audit.shopDomain}`}
      backAction={{ content: "Dashboard", url: "/app" }}
      primaryAction={{
        content: "Download PDF Report",
        onAction: handleDownloadPDF,
      }}
      secondaryActions={[
        {
          content: "Audit Another Product",
          onAction: () => navigate("/app"),
        },
        {
          content: "Re-run Audit",
          onAction: () => {
            setIsLoading(true);
            setAudit(null);
            setSimgym(null);
            setGtinReport(null);
            setError(null);
            setDiff(null);
            fetcher.submit(
              { productId },
              { method: "POST", action: "/api/audit", encType: "application/json" }
            );
          },
        },
      ]}
    >
      <Layout>
        {/* Diff banner — full width above score */}
        {diff && (
          <Layout.Section>
            <AuditDiffBanner diff={diff} />
          </Layout.Section>
        )}

        {/* Dual protocol scores — UCP vs ACP */}
        {audit.acpScore != null && (
          <Layout.Section>
            <DualScoreCard
              ucpScore={audit.score}
              acpScore={audit.acpScore}
              ucpGapCount={audit.gaps.length}
              acpGapCount={audit.acpGaps?.length ?? 0}
            />
          </Layout.Section>
        )}

        {/* GTIN Health — headline feature */}
        {gtinReport && (
          <Layout.Section>
            <GtinHealthCard
              report={gtinReport}
              productTitle={audit.productTitle}
            />
          </Layout.Section>
        )}

        {/* Left column: Score + Breakdown */}
        <Layout.Section variant="oneThird">
          <ScoreCard audit={audit} />
        </Layout.Section>

        {/* Autofill Panel — only when UCP metafield gaps exist */}
        {audit.gaps.some((g) => g.field.startsWith("ucp:")) && (
          <Layout.Section>
            <AutofillPanel
              productId={productId}
              gaps={audit.gaps.filter((g) => g.field.startsWith("ucp:"))}
            />
          </Layout.Section>
        )}

        {/* Right column: Gaps + Mutations */}
        <Layout.Section>
          <BlockStack gap="500">
            <GapTable gaps={audit.gaps} />
            <MutationBlock mutations={audit.topMutations} productId={productId} />
          </BlockStack>
        </Layout.Section>

        {/* Full width: SimGym */}
        {simgym && (
          <Layout.Section>
            <SimGymTable simgym={simgym} />
          </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}
