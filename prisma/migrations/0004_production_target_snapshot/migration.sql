CREATE TABLE "ProductionTargetSnapshot" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "sourceTitle" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "associatedUserId" TEXT,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductionTargetSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProductionTargetSnapshot_sourceKey_key" ON "ProductionTargetSnapshot"("sourceKey");
ALTER TABLE "ProductionTargetSnapshot" ADD CONSTRAINT "ProductionTargetSnapshot_associatedUserId_fkey" FOREIGN KEY ("associatedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProductionTargetSnapshot" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "ProductionTargetSnapshot" FROM PUBLIC, anon, authenticated;
