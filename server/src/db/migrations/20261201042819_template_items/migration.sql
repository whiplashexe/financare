CREATE SEQUENCE "public"."transaction_template_item_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "transaction_template_item" (
	"id" varchar(20) PRIMARY KEY DEFAULT prefixed_id('TPI', nextval('transaction_template_item_id_seq')),
	"template_id" varchar(20) NOT NULL,
	"name" varchar(150) NOT NULL,
	"quantity" numeric(10,3),
	"unit" varchar(20),
	"total_price" bigint NOT NULL,
	"kind" "transaction_item_kind" DEFAULT 'ITEM'::"transaction_item_kind" NOT NULL,
	"rate" numeric(5,2),
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transaction_template_item_position_unique" UNIQUE("template_id","position"),
	CONSTRAINT "transaction_template_item_id_format" CHECK ("id" ~ '^TPI[0-9]{3,}$'),
	CONSTRAINT "transaction_template_item_quantity_range" CHECK ("quantity" > 0 AND "quantity" <= 9999999.999),
	CONSTRAINT "transaction_template_item_total_price_range" CHECK ("total_price" BETWEEN 0 AND 999999999999),
	CONSTRAINT "transaction_template_item_rate_by_kind" CHECK (("kind" = 'ITEM' AND "rate" IS NULL) OR ("kind" <> 'ITEM' AND "rate" > 0 AND "rate" <= 100)),
	CONSTRAINT "transaction_template_item_position_range" CHECK ("position" BETWEEN 0 AND 99)
);
--> statement-breakpoint
CREATE INDEX "transaction_template_item_template_id_idx" ON "transaction_template_item" ("template_id");--> statement-breakpoint
ALTER TABLE "transaction_template_item" ADD CONSTRAINT "transaction_template_item_qsZ1Am7RuUas_fkey" FOREIGN KEY ("template_id") REFERENCES "transaction_template"("id") ON DELETE CASCADE;