-- CreateEnum
CREATE TYPE "revision_kind" AS ENUM ('MANUAL', 'AUTO');

-- CreateTable
CREATE TABLE "revisions" (
    "id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "kind" "revision_kind" NOT NULL,
    "label" TEXT,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "revisions_document_id_created_at_idx" ON "revisions"("document_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "revisions" ADD CONSTRAINT "revisions_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
