ALTER TABLE "feedback_invites" ADD COLUMN "product_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "feedback_invites" ADD CONSTRAINT "feedback_invites_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_invites_product_id_idx" ON "feedback_invites" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "feedback_invites_created_at_idx" ON "feedback_invites" USING btree ("created_at");