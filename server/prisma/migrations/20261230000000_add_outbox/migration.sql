-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "outbox" (
    "id" SERIAL NOT NULL,
    "history_id" INTEGER NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(3),

    CONSTRAINT "outbox_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "outbox_sent_at_only_when_sent" CHECK (("status" = 'SENT') = ("sent_at" IS NOT NULL))
);

-- CreateIndex
CREATE UNIQUE INDEX "outbox_history_id_key" ON "outbox"("history_id");

-- CreateIndex
CREATE INDEX "outbox_status_id_idx" ON "outbox"("status", "id");

-- AddForeignKey
ALTER TABLE "outbox" ADD CONSTRAINT "outbox_history_id_fkey" FOREIGN KEY ("history_id") REFERENCES "order_history"("id") ON DELETE CASCADE ON UPDATE CASCADE;
