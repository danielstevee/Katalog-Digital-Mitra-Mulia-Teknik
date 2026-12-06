CREATE TYPE "public"."feedback_category" AS ENUM('service', 'purchase', 'rental');--> statement-breakpoint
CREATE TYPE "public"."product_event_type" AS ENUM('click', 'rent', 'buy');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."sentiment_label" AS ENUM('positive', 'negative');--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"invite_id" integer,
	"order_ref" text NOT NULL,
	"category" "feedback_category" NOT NULL,
	"item_name" text NOT NULL,
	"customer_name" text NOT NULL,
	"rating" smallint NOT NULL,
	"message" text NOT NULL,
	"sentiment_label" "sentiment_label",
	"sentiment_score" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_invite_id_unique" UNIQUE("invite_id"),
	CONSTRAINT "feedback_order_ref_unique" UNIQUE("order_ref"),
	CONSTRAINT "feedback_rating_check" CHECK ("feedback"."rating" between 1 and 5),
	CONSTRAINT "feedback_sentiment_score_check" CHECK ("feedback"."sentiment_score" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "feedback_invites" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"order_ref" text NOT NULL,
	"category" "feedback_category" NOT NULL,
	"item_name" text NOT NULL,
	"customer_name" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_invites_token_unique" UNIQUE("token"),
	CONSTRAINT "feedback_invites_order_ref_unique" UNIQUE("order_ref")
);
--> statement-breakpoint
CREATE TABLE "product_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"event_type" "product_event_type" NOT NULL,
	"session_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"price" bigint NOT NULL,
	"category" text NOT NULL,
	"specifications" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"compatibility" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"image_url" text,
	"status" "product_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_price_check" CHECK ("products"."price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_invite_id_feedback_invites_id_fk" FOREIGN KEY ("invite_id") REFERENCES "public"."feedback_invites"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_events" ADD CONSTRAINT "product_events_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_category_created_idx" ON "feedback" USING btree ("category","created_at");--> statement-breakpoint
CREATE INDEX "feedback_rating_idx" ON "feedback" USING btree ("rating");--> statement-breakpoint
CREATE INDEX "feedback_sentiment_label_idx" ON "feedback" USING btree ("sentiment_label");--> statement-breakpoint
CREATE INDEX "feedback_created_at_idx" ON "feedback" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "product_events_product_id_idx" ON "product_events" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_events_event_type_idx" ON "product_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "product_events_session_created_idx" ON "product_events" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "product_events_created_at_idx" ON "product_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "products_status_category_idx" ON "products" USING btree ("status","category");--> statement-breakpoint
CREATE INDEX "products_category_idx" ON "products" USING btree ("category");