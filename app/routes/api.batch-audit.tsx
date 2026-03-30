import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { processBatchAudit } from "../lib/batch-processor.server";
import { logger } from "../lib/logger.server";
import { safeErrorMessage } from "../lib/validation.server";

const PRODUCTS_QUERY = `
  query ListProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      edges {
        node {
          id
          title
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

const COLLECTION_PRODUCTS_QUERY = `
  query GetCollectionProducts($id: ID!, $first: Int!, $after: String) {
    collection(id: $id) {
      products(first: $first, after: $after) {
        edges {
          node {
            id
            title
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;

interface ProductsQueryResult {
  products: {
    edges: Array<{ node: { id: string; title: string } }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface CollectionProductsQueryResult {
  collection: {
    products: {
      edges: Array<{ node: { id: string; title: string } }>;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  } | null;
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  try {
    const body = (await request.json()) as {
      all?: boolean;
      productIds?: string[];
      collectionId?: string;
      unscoredOnly?: boolean;
    };

    let productEntries: Array<{ id: string; title: string }> = [];

    if (body.collectionId) {
      // Fetch products from a specific collection
      let hasNextPage = true;
      let cursor: string | null = null;

      while (hasNextPage && productEntries.length < 250) {
        const remaining = 250 - productEntries.length;
        const pageSize = Math.min(remaining, 50);

        const response = await admin.graphql(COLLECTION_PRODUCTS_QUERY, {
          variables: { id: body.collectionId, first: pageSize, after: cursor },
        });
        const { data } = (await response.json()) as {
          data: CollectionProductsQueryResult;
        };

        if (!data.collection) {
          return json(
            { success: false, error: "Collection not found" },
            { status: 404 },
          );
        }

        const edges = data.collection.products.edges;
        for (const edge of edges) {
          productEntries.push({ id: edge.node.id, title: edge.node.title });
        }

        hasNextPage = data.collection.products.pageInfo.hasNextPage;
        cursor = data.collection.products.pageInfo.endCursor;
      }
    } else if (body.all) {
      // Fetch up to 250 products via paginated GraphQL
      let hasNextPage = true;
      let cursor: string | null = null;

      while (hasNextPage && productEntries.length < 250) {
        const remaining = 250 - productEntries.length;
        const pageSize = Math.min(remaining, 50);

        const response = await admin.graphql(PRODUCTS_QUERY, {
          variables: { first: pageSize, after: cursor },
        });
        const { data } = (await response.json()) as { data: ProductsQueryResult };

        const edges = data.products.edges;
        for (const edge of edges) {
          productEntries.push({ id: edge.node.id, title: edge.node.title });
        }

        hasNextPage = data.products.pageInfo.hasNextPage;
        cursor = data.products.pageInfo.endCursor;
      }
    } else if (body.productIds && Array.isArray(body.productIds)) {
      if (body.productIds.length > 250) {
        return json(
          { success: false, error: "Maximum 250 product IDs per batch." },
          { status: 400 },
        );
      }
      productEntries = body.productIds.map((id) => ({ id, title: "" }));
    } else {
      return json(
        {
          success: false,
          error:
            "Provide { all: true }, { collectionId: '...' }, or { productIds: [...] }",
        },
        { status: 400 },
      );
    }

    // Filter out already-scored products if unscoredOnly is set
    if (body.unscoredOnly && productEntries.length > 0) {
      const scoredProductIds = await prisma.auditResult.findMany({
        where: {
          shopDomain,
          productId: { in: productEntries.map((p) => p.id) },
        },
        select: { productId: true },
      });
      const scoredSet = new Set(scoredProductIds.map((r) => r.productId));
      productEntries = productEntries.filter((p) => !scoredSet.has(p.id));
    }

    if (productEntries.length === 0) {
      return json(
        { success: false, error: "No products found to audit" },
        { status: 400 },
      );
    }

    // Create batch + items in a transaction
    const batch = await prisma.batchAudit.create({
      data: {
        shopDomain,
        totalProducts: productEntries.length,
        items: {
          create: productEntries.map((p) => ({
            productId: p.id,
            productTitle: p.title,
          })),
        },
      },
    });

    // Fire and forget — do NOT await
    processBatchAudit(batch.id, admin, shopDomain).catch((err) => {
      logger.error("Background batch audit failed", {
        batchId: batch.id,
        error: err instanceof Error ? err.message : String(err),
      });
    });

    return json({
      success: true,
      batchId: batch.id,
      totalProducts: productEntries.length,
    });
  } catch (error) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(error, correlationId);
    return json(
      { success: false, error: userMessage, correlationId },
      { status: 500 },
    );
  }
};
