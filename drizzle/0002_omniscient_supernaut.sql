CREATE TABLE "product_recommendations" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"recommended_product_id" integer NOT NULL,
	"rank" smallint NOT NULL,
	"score" real NOT NULL,
	"reason" text NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_recommendations_rank_check" CHECK ("product_recommendations"."rank" between 1 and 10),
	CONSTRAINT "product_recommendations_score_check" CHECK ("product_recommendations"."score" between 0 and 1),
	CONSTRAINT "product_recommendations_not_self_check" CHECK ("product_recommendations"."product_id" <> "product_recommendations"."recommended_product_id")
);
--> statement-breakpoint
DROP INDEX "products_status_category_idx";--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "price" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_recommendations" ADD CONSTRAINT "product_recommendations_recommended_product_id_products_id_fk" FOREIGN KEY ("recommended_product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "product_recommendations_product_rank_uidx" ON "product_recommendations" USING btree ("product_id","rank");--> statement-breakpoint
CREATE UNIQUE INDEX "product_recommendations_pair_uidx" ON "product_recommendations" USING btree ("product_id","recommended_product_id");--> statement-breakpoint
CREATE INDEX "product_recommendations_recommended_id_idx" ON "product_recommendations" USING btree ("recommended_product_id");--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "specifications";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "compatibility";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "status";--> statement-breakpoint
DROP TYPE "public"."product_status";