import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { authenticate } from "~/shopify.server";
import db from "~/db.server";
import {
  Page,
  Layout,
  Card,
  DataTable,
  Badge,
  Button,
  EmptyState,
  Text,
  Box,
  BlockStack,
} from "@shopify/polaris";
import type { LoaderFunctionArgs } from "@remix-run/node";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  const audits = await db.auditResult.findMany({
    where: { shopDomain },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      productId: true,
      productTitle: true,
      score: true,
      gapsJson: true,
      createdAt: true,
    },
  });

  return json({
    audits: audits.map((a) => ({
      id: a.id,
      productId: a.productId,
      productTitle: a.productTitle,
      score: a.score,
      gapCount: (() => {
        try {
          return (JSON.parse(a.gapsJson) as unknown[]).length;
        } catch {
          return 0;
        }
      })(),
      analyzedAt: a.createdAt.toISOString(),
    })),
  });
}

function scoreBadge(score: number) {
  if (score >= 70) return <Badge tone="success">{`${score}/100`}</Badge>;
  if (score >= 40) return <Badge tone="attention">{`${score}/100`}</Badge>;
  return <Badge tone="critical">{`${score}/100`}</Badge>;
}

export default function HistoryPage() {
  const { audits } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  if (audits.length === 0) {
    return (
      <Page title="Audit History">
        <Layout>
          <Layout.Section>
            <Card>
              <EmptyState
                heading="No audits yet"
                action={{
                  content: "Run your first audit",
                  onAction: () => navigate("/app"),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  Audit a product to see its UCP AI readability score and
                  compliance gaps.
                </p>
              </EmptyState>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    );
  }

  const rows = audits.map((audit) => [
    <Button
      key={audit.id}
      variant="plain"
      onClick={() =>
        navigate(`/app/audit/${encodeURIComponent(audit.productId)}`)
      }
    >
      {audit.productTitle}
    </Button>,
    scoreBadge(audit.score),
    <Text
      as="span"
      key={`gaps-${audit.id}`}
      tone={audit.gapCount > 5 ? "critical" : "subdued"}
    >
      {`${audit.gapCount} gaps`}
    </Text>,
    new Date(audit.analyzedAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    <Button
      key={`view-${audit.id}`}
      size="slim"
      onClick={() =>
        navigate(`/app/audit/${encodeURIComponent(audit.productId)}`)
      }
    >
      View
    </Button>,
  ]);

  return (
    <Page
      title="Audit History"
      subtitle={`${audits.length} audit${audits.length === 1 ? "" : "s"} on file`}
      primaryAction={{
        content: "New Audit",
        onAction: () => navigate("/app"),
      }}
    >
      <Layout>
        <Layout.Section>
          <BlockStack gap="400">
            <Box
              background="bg-surface-secondary"
              padding="400"
              borderRadius="200"
            >
              <Text as="p" variant="bodySm" tone="subdued">
                Audits are cached per product. Re-running an audit on the same
                product will overwrite the previous result.
              </Text>
            </Box>

            <Card padding="0">
              <DataTable
                columnContentTypes={["text", "text", "text", "text", "text"]}
                headings={["Product", "Score", "Gaps", "Analyzed", ""]}
                rows={rows}
              />
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
