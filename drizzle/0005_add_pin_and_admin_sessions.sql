CREATE TABLE "admin_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"pin_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "admin_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "admin_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pin" (
	"id" serial PRIMARY KEY NOT NULL,
	"pin" text NOT NULL,
	"label" text DEFAULT 'default' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pin" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_pin_id_pin_id_fk" FOREIGN KEY ("pin_id") REFERENCES "public"."pin"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_sessions_pin_id_idx" ON "admin_sessions" USING btree ("pin_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pin_label_uidx" ON "pin" USING btree ("label");--> statement-breakpoint
INSERT INTO "pin" ("label", "pin")
VALUES (
	'default',
	'scrypt:f6b222e285054591036bce70c2fcd2da:ab2ae97960c268efbd63542ffe69fea6fb0b793f70ae358cd81b3fd6165ea9f690e4ce40801092ea3ab36408add31cf959e25d75dc3664009ea8e9786dd4ee93'
)
ON CONFLICT ("label") DO NOTHING;
