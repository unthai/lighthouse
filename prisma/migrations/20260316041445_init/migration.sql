-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditResult" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productTitle" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "scoreBreakdownJson" TEXT NOT NULL,
    "gapsJson" TEXT NOT NULL,
    "topMutationsJson" TEXT NOT NULL,
    "ucpManifestFound" BOOLEAN NOT NULL DEFAULT false,
    "llmsTxtFound" BOOLEAN NOT NULL DEFAULT false,
    "geminiAnalysis" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimGymResult" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "personasJson" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SimGymResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchAudit" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "totalProducts" INTEGER NOT NULL DEFAULT 0,
    "completedProducts" INTEGER NOT NULL DEFAULT 0,
    "failedProducts" INTEGER NOT NULL DEFAULT 0,
    "averageScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BatchAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchAuditItem" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productTitle" TEXT NOT NULL DEFAULT '',
    "score" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BatchAuditItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutationLog" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "mutationText" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "userErrors" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutationLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditResult_shopDomain_productId_idx" ON "AuditResult"("shopDomain", "productId");

-- CreateIndex
CREATE INDEX "SimGymResult_shopDomain_productId_idx" ON "SimGymResult"("shopDomain", "productId");

-- CreateIndex
CREATE INDEX "BatchAudit_shopDomain_idx" ON "BatchAudit"("shopDomain");

-- CreateIndex
CREATE INDEX "BatchAuditItem_batchId_idx" ON "BatchAuditItem"("batchId");

-- CreateIndex
CREATE INDEX "MutationLog_shopDomain_productId_idx" ON "MutationLog"("shopDomain", "productId");

-- AddForeignKey
ALTER TABLE "BatchAuditItem" ADD CONSTRAINT "BatchAuditItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "BatchAudit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
