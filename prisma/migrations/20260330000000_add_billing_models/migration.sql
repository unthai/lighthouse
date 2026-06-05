-- CreateTable
CREATE TABLE "ShopSubscription" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'free',
    "shopifySubscriptionId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyAuditUsage" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "auditCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyAuditUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopSubscription_shopDomain_key" ON "ShopSubscription"("shopDomain");

-- CreateIndex
CREATE INDEX "ShopSubscription_shopDomain_idx" ON "ShopSubscription"("shopDomain");

-- CreateIndex
CREATE UNIQUE INDEX "DailyAuditUsage_shopDomain_date_key" ON "DailyAuditUsage"("shopDomain", "date");

-- CreateIndex
CREATE INDEX "DailyAuditUsage_shopDomain_date_idx" ON "DailyAuditUsage"("shopDomain", "date");
