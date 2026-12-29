-- Lets the server reject a change made from an out-of-date page, or by a double click.
ALTER TABLE "orders" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
