import { json } from "@remix-run/node";
import {
  useLoaderData,
  useNavigate,
  useNavigation,
} from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  TextField,
  Button,
  Banner,
  Box,
  List,
  Divider,
  Badge,
  Spinner,
} from "@shopify/polaris";
import { useState } from "react";
import { authenticate } from "../shopify.server";
import type { LoaderFunctionArgs } from "@remix-run/node";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  const isMockMode =
    !process.env.GEMINI_API_KEY || process.env.MOCK_MODE === "true";
  return json({ isMockMode });
};

export default function Index() {
  const { isMockMode } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [productInput, setProductInput] = useState("");
  const [inputError, setInputError] = useState("");

  const isLoading = navigation.state !== "idle";

  const handleAudit = () => {
    setInputError("");
    if (!productInput.trim()) return;

    // Try to extract product ID from URL or use directly
    let productId = productInput.trim();

    // Handle Shopify admin URLs like /admin/products/12345
    const urlMatch = productId.match(/\/products\/(\d+)/);
    if (urlMatch) {
      productId = urlMatch[1];
    }

    const numericId = productId.replace(/\D/g, "");
    if (!numericId) {
      setInputError("Could not extract a valid numeric product ID from your input.");
      return;
    }

    navigate(`/app/audit/${encodeURIComponent(`gid://shopify/Product/${numericId}`)}`);
  };

  const handleMockAudit = () => {
    navigate(
      `/app/audit/${encodeURIComponent("gid://shopify/Product/8142396547234")}`
    );
  };

  return (
    <Page title="Project Lighthouse" fullWidth>
      <Layout>
        <Layout.Section>
          <BlockStack gap="600">
            {isMockMode && (
              <Banner
                tone="warning"
                title="Mock Mode Active"
                action={{ content: "View .env.example", url: "#" }}
              >
                <Text as="p" variant="bodySm">
                  <code>GEMINI_API_KEY</code> is not set. Audits will use sample
                  data to demonstrate the full scoring and SimGym experience.
                </Text>
              </Banner>
            )}

            {/* Hero */}
            <Card>
              <BlockStack gap="400">
                <BlockStack gap="150">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="h1" variant="headingXl" fontWeight="bold">
                      AI Readability Auditor
                    </Text>
                    <Badge tone="info">UCP 2026-01-11</Badge>
                  </InlineStack>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    Analyze any product against the Universal Commerce Protocol
                    standard. Get a 0–100 AI Visibility Score, a ranked Fix List,
                    and 5 ready-to-run GraphQL mutations.
                  </Text>
                </BlockStack>

                <Divider />

                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Audit a Product
                  </Text>
                  <TextField
                    label="Product ID or Admin URL"
                    value={productInput}
                    onChange={(val) => { setProductInput(val); setInputError(""); }}
                    placeholder="e.g. 8142396547234 or /admin/products/8142396547234"
                    helpText="Enter the numeric Shopify product ID or paste the admin URL"
                    error={inputError || undefined}
                    autoComplete="off"
                    connectedRight={
                      <Button
                        variant="primary"
                        onClick={handleAudit}
                        loading={isLoading}
                        disabled={!productInput.trim()}
                      >
                        Audit Product
                      </Button>
                    }
                  />
                </BlockStack>

                <InlineStack gap="200">
                  <Button variant="secondary" onClick={handleMockAudit}>
                    Run Demo Audit (Mock Product)
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>

            {/* What gets checked */}
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">
                  What Gets Audited
                </Text>
                <Layout>
                  <Layout.Section variant="oneThird">
                    <BlockStack gap="200">
                      <Text as="h3" variant="headingSm" fontWeight="bold">
                        Structured Data
                      </Text>
                      <List>
                        <List.Item>ProductGroup + variesBy</List.Item>
                        <List.Item>GTIN per variant</List.Item>
                        <List.Item>SKU coverage</List.Item>
                        <List.Item>Brand declaration</List.Item>
                      </List>
                    </BlockStack>
                  </Layout.Section>
                  <Layout.Section variant="oneThird">
                    <BlockStack gap="200">
                      <Text as="h3" variant="headingSm" fontWeight="bold">
                        AI Semantic Context
                      </Text>
                      <List>
                        <List.Item>Use-case context (when/where to wear)</List.Item>
                        <List.Item>Care instructions</List.Item>
                        <List.Item>Fit guidance</List.Item>
                        <List.Item>Temperature range</List.Item>
                      </List>
                    </BlockStack>
                  </Layout.Section>
                  <Layout.Section variant="oneThird">
                    <BlockStack gap="200">
                      <Text as="h3" variant="headingSm" fontWeight="bold">
                        Transaction Readiness
                      </Text>
                      <List>
                        <List.Item>Shipping details + ETA</List.Item>
                        <List.Item>Return policy</List.Item>
                        <List.Item>/.well-known/ucp manifest</List.Item>
                        <List.Item>/llms.txt presence</List.Item>
                      </List>
                    </BlockStack>
                  </Layout.Section>
                </Layout>
              </BlockStack>
            </Card>

            {/* Score legend */}
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Score Guide
                </Text>
                <InlineStack gap="400" wrap>
                  {[
                    { range: "70–100", label: "AI-Ready", tone: "success" as const, desc: "AI agents will confidently recommend and transact" },
                    { range: "40–69", label: "Needs Work", tone: "warning" as const, desc: "Agents may ask follow-up questions before buying" },
                    { range: "1–39", label: "At Risk", tone: "critical" as const, desc: "Agents likely skip or fail to recommend this product" },
                  ].map((item) => (
                    <Box
                      key={item.range}
                      background="bg-fill-secondary"
                      borderRadius="200"
                      padding="300"
                      minWidth="180px"
                    >
                      <BlockStack gap="150">
                        <InlineStack gap="200" blockAlign="center">
                          <Badge tone={item.tone}>{item.range}</Badge>
                          <Text as="span" fontWeight="bold" variant="bodySm">
                            {item.label}
                          </Text>
                        </InlineStack>
                        <Text as="p" variant="bodySm" tone="subdued">
                          {item.desc}
                        </Text>
                      </BlockStack>
                    </Box>
                  ))}
                </InlineStack>
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
