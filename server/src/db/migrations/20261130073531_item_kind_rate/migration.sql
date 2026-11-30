CREATE TYPE "transaction_item_kind" AS ENUM('ITEM', 'TAX', 'SERVICE');--> statement-breakpoint
ALTER TABLE "transaction_item" ADD COLUMN "kind" "transaction_item_kind" DEFAULT 'ITEM'::"transaction_item_kind" NOT NULL;--> statement-breakpoint
ALTER TABLE "transaction_item" ADD COLUMN "rate" numeric(5,2);--> statement-breakpoint
ALTER TABLE "transaction_item" ADD CONSTRAINT "transaction_item_rate_by_kind" CHECK (("kind" = 'ITEM' AND "rate" IS NULL) OR ("kind" <> 'ITEM' AND "rate" > 0 AND "rate" <= 100));