import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopDomain = session.shop;
  const batchId = params.batchId;

  if (!batchId) {
    return json({ success: false, error: "Missing batchId" }, { status: 400 });
  }

  const batch = await prisma.batchAudit.findFirst({
    where: { id: batchId, shopDomain },
    include: {
      items: {
        orderBy: [{ score: "asc" }],
      },
    },
  });

  if (!batch) {
    return json({ success: false, error: "Batch not found" }, { status: 404 });
  }

  return json({
    success: true,
    batch: {
      id: batch.id,
      status: batch.status,
      totalProducts: batch.totalProducts,
      completedProducts: batch.completedProducts,
      failedProducts: batch.failedProducts,
      averageScore: batch.averageScore,
      lastCursor: batch.lastCursor,
      totalStoreProducts: batch.totalStoreProducts,
      hasMore:
        batch.lastCursor !== null &&
        batch.totalStoreProducts !== null &&
        batch.totalProducts < batch.totalStoreProducts,
      createdAt: batch.createdAt.toISOString(),
      updatedAt: batch.updatedAt.toISOString(),
      items: batch.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productTitle: item.productTitle,
        score: item.score,
        status: item.status,
        errorMessage: item.errorMessage,
      })),
    },
  });
};
