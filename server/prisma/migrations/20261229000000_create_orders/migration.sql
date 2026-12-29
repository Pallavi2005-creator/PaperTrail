-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Service" AS ENUM ('POLICE_CERT', 'APOSTILLE', 'FINGERPRINT');

-- CreateEnum
CREATE TYPE "Stage" AS ENUM ('RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "ChangeType" AS ENUM ('ADVANCED', 'HELD', 'RESUMED');

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "service" "Service" NOT NULL,
    "received_on" DATE NOT NULL,
    "stage" "Stage" NOT NULL DEFAULT 'RECEIVED',
    "stage_since" DATE NOT NULL,
    "needed_by" DATE,
    "held_from" "Stage",
    "hold_reason" TEXT,
    "possible_duplicate" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_history" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "type" "ChangeType" NOT NULL,
    "from_stage" "Stage" NOT NULL,
    "to_stage" "Stage" NOT NULL,
    "reason" TEXT,
    "changed_by" TEXT NOT NULL,
    "changed_on" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_reference_key" ON "orders"("reference");

-- CreateIndex
CREATE INDEX "orders_stage_idx" ON "orders"("stage");

-- CreateIndex
CREATE INDEX "order_history_order_id_id_idx" ON "order_history"("order_id", "id");

-- AddForeignKey
ALTER TABLE "order_history" ADD CONSTRAINT "order_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Rules Prisma cannot express. The server checks these too; the database is the last line of defence.

ALTER TABLE "orders"
    ADD CONSTRAINT "orders_reference_not_blank" CHECK (btrim("reference") <> ''),
    ADD CONSTRAINT "orders_email_is_clean" CHECK ("email" = lower(btrim("email")) AND "email" <> ''),
    ADD CONSTRAINT "orders_stage_since_after_received" CHECK ("stage_since" >= "received_on"),
    -- An order has a "held from" stage exactly when it is on hold.
    ADD CONSTRAINT "orders_held_from_only_on_hold" CHECK (("stage" = 'ON_HOLD') = ("held_from" IS NOT NULL)),
    ADD CONSTRAINT "orders_held_from_is_holdable" CHECK ("held_from" NOT IN ('ON_HOLD', 'DELIVERED')),
    -- The reason may be null on hold because old data has gaps (PT-1009). New holds need one: see order_history.
    ADD CONSTRAINT "orders_hold_reason_only_on_hold" CHECK ("hold_reason" IS NULL OR ("stage" = 'ON_HOLD' AND btrim("hold_reason") <> ''));

ALTER TABLE "order_history"
    ADD CONSTRAINT "history_changed_by_not_blank" CHECK (btrim("changed_by") <> ''),
    ADD CONSTRAINT "history_stage_changed" CHECK ("from_stage" <> "to_stage"),
    ADD CONSTRAINT "history_type_matches_stages" CHECK (
        ("type" = 'HELD') = ("to_stage" = 'ON_HOLD') AND ("type" = 'RESUMED') = ("from_stage" = 'ON_HOLD')
    ),
    ADD CONSTRAINT "history_reason_only_for_holds" CHECK (
        ("type" = 'HELD' AND "reason" IS NOT NULL AND btrim("reason") <> '') OR ("type" <> 'HELD' AND "reason" IS NULL)
    );
