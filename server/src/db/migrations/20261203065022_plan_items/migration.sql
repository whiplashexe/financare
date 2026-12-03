CREATE SEQUENCE "public"."one_time_plan_item_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE SEQUENCE "public"."recurring_plan_item_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "one_time_plan_item" (
	"id" varchar(20) PRIMARY KEY DEFAULT prefixed_id('OPI', nextval('one_time_plan_item_id_seq')),
	"plan_id" varchar(20) NOT NULL,
	"name" varchar(150) NOT NULL,
	"quantity" numeric(10,3),
	"unit" varchar(20),
	"total_price" bigint NOT NULL,
	"kind" "transaction_item_kind" DEFAULT 'ITEM'::"transaction_item_kind" NOT NULL,
	"rate" numeric(5,2),
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "one_time_plan_item_position_unique" UNIQUE("plan_id","position"),
	CONSTRAINT "one_time_plan_item_id_format" CHECK ("id" ~ '^OPI[0-9]{3,}$'),
	CONSTRAINT "one_time_plan_item_quantity_range" CHECK ("quantity" > 0 AND "quantity" <= 9999999.999),
	CONSTRAINT "one_time_plan_item_total_price_range" CHECK ("total_price" BETWEEN 0 AND 999999999999),
	CONSTRAINT "one_time_plan_item_rate_by_kind" CHECK (("kind" = 'ITEM' AND "rate" IS NULL) OR ("kind" <> 'ITEM' AND "rate" > 0 AND "rate" <= 100)),
	CONSTRAINT "one_time_plan_item_position_range" CHECK ("position" BETWEEN 0 AND 99)
);
--> statement-breakpoint
CREATE TABLE "recurring_plan_item" (
	"id" varchar(20) PRIMARY KEY DEFAULT prefixed_id('RPI', nextval('recurring_plan_item_id_seq')),
	"plan_id" varchar(20) NOT NULL,
	"name" varchar(150) NOT NULL,
	"quantity" numeric(10,3),
	"unit" varchar(20),
	"total_price" bigint NOT NULL,
	"kind" "transaction_item_kind" DEFAULT 'ITEM'::"transaction_item_kind" NOT NULL,
	"rate" numeric(5,2),
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_plan_item_position_unique" UNIQUE("plan_id","position"),
	CONSTRAINT "recurring_plan_item_id_format" CHECK ("id" ~ '^RPI[0-9]{3,}$'),
	CONSTRAINT "recurring_plan_item_quantity_range" CHECK ("quantity" > 0 AND "quantity" <= 9999999.999),
	CONSTRAINT "recurring_plan_item_total_price_range" CHECK ("total_price" BETWEEN 0 AND 999999999999),
	CONSTRAINT "recurring_plan_item_rate_by_kind" CHECK (("kind" = 'ITEM' AND "rate" IS NULL) OR ("kind" <> 'ITEM' AND "rate" > 0 AND "rate" <= 100)),
	CONSTRAINT "recurring_plan_item_position_range" CHECK ("position" BETWEEN 0 AND 99)
);
--> statement-breakpoint
CREATE INDEX "one_time_plan_item_plan_id_idx" ON "one_time_plan_item" ("plan_id");--> statement-breakpoint
CREATE INDEX "recurring_plan_item_plan_id_idx" ON "recurring_plan_item" ("plan_id");--> statement-breakpoint
ALTER TABLE "one_time_plan_item" ADD CONSTRAINT "one_time_plan_item_plan_id_one_time_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "one_time_plan"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "recurring_plan_item" ADD CONSTRAINT "recurring_plan_item_plan_id_recurring_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "recurring_plan"("id") ON DELETE CASCADE;