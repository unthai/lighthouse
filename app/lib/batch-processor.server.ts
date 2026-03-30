import prisma from "../db.server";
import { runAuditPipeline } from "./audit-pipeline.server";
import { logger } from "./logger.server";
import { recordUsage } from "./usage-tracker.server";
import type { AdminClient } from "./types";

const CONCURRENCY_LIMIT = 3;

/**
 * Processes all items in a batch audit, running audits with controlled concurrency.
 * Updates item statuses and batch progress as it goes.
 * This function is designed to be called fire-and-forget.
 */
export async function processBatchAudit(
  batchId: string,
  admin: AdminClient,
  shopDomain: string,
): Promise<void> {
  try {
    // Mark batch as running
    await prisma.batchAudit.update({
      where: { id: batchId },
      data: { status: "RUNNING" },
    });

    const items = await prisma.batchAuditItem.findMany({
      where: { batchId },
      orderBy: { createdAt: "asc" },
    });

    // Process items in chunks of CONCURRENCY_LIMIT
    for (let i = 0; i < items.length; i += CONCURRENCY_LIMIT) {
      const chunk = items.slice(i, i + CONCURRENCY_LIMIT);

      const results = await Promise.allSettled(
        chunk.map((item) => processItem(item.id, item.productId, admin, shopDomain)),
      );

      // Update batch progress after each chunk
      let completedDelta = 0;
      let failedDelta = 0;
      for (const result of results) {
        if (result.status === "fulfilled") {
          if (result.value.success) {
            completedDelta++;
          } else {
            failedDelta++;
          }
        } else {
          failedDelta++;
        }
      }

      await prisma.batchAudit.update({
        where: { id: batchId },
        data: {
          completedProducts: { increment: completedDelta },
          failedProducts: { increment: failedDelta },
        },
      });
    }

    // Calculate average score from completed items
    const completedItems = await prisma.batchAuditItem.findMany({
      where: { batchId, status: "COMPLETED", score: { not: null } },
      select: { score: true },
    });

    const averageScore =
      completedItems.length > 0
        ? completedItems.reduce((sum, item) => sum + (item.score ?? 0), 0) /
          completedItems.length
        : null;

    await prisma.batchAudit.update({
      where: { id: batchId },
      data: {
        status: "COMPLETED",
        averageScore,
      },
    });

    logger.info("Batch audit completed", {
      batchId,
      totalItems: items.length,
      averageScore: averageScore ?? 0,
    });
  } catch (error) {
    logger.error("Batch audit failed", {
      batchId,
      error: error instanceof Error ? error.message : String(error),
    });

    await prisma.batchAudit
      .update({
        where: { id: batchId },
        data: { status: "FAILED" },
      })
      .catch(() => {
        // Swallow error — we already logged the root cause
      });
  }
}

async function processItem(
  itemId: string,
  productId: string,
  admin: AdminClient,
  shopDomain: string,
): Promise<{ success: boolean }> {
  try {
    // Mark item as running
    await prisma.batchAuditItem.update({
      where: { id: itemId },
      data: { status: "RUNNING" },
    });

    const { audit } = await runAuditPipeline(admin, shopDomain, productId, { useFlash: true });
    recordUsage(2); // 1 Gemini analysis + 1 SimGym

    await prisma.batchAuditItem.update({
      where: { id: itemId },
      data: {
        status: "COMPLETED",
        score: audit.score,
        productTitle: audit.productTitle,
      },
    });

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    logger.warn("Batch audit item failed", {
      itemId,
      productId,
      error: errorMessage,
    });

    await prisma.batchAuditItem.update({
      where: { id: itemId },
      data: {
        status: "FAILED",
        errorMessage,
      },
    });

    return { success: false };
  }
}
