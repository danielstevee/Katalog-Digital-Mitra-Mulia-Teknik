-- Preview migration for the existing repository schema (0000 + 0001).
-- Preferred workflow: replace src/db/schema.ts, then run `pnpm db:generate`
-- and review the generated Drizzle migration before `pnpm db:migrate`.
-- Do NOT apply this preview manually and also run the generated migration.

ALTER TABLE public.products
  ALTER COLUMN price DROP NOT NULL;

ALTER TABLE public.products
  DROP COLUMN IF EXISTS specifications,
  DROP COLUMN IF EXISTS compatibility,
  DROP COLUMN IF EXISTS status;

DROP TYPE IF EXISTS public.product_status;

CREATE TABLE public.product_recommendations (
  id serial PRIMARY KEY,
  product_id integer NOT NULL
    REFERENCES public.products(id) ON DELETE CASCADE,
  recommended_product_id integer NOT NULL
    REFERENCES public.products(id) ON DELETE CASCADE,
  rank smallint NOT NULL,
  score real NOT NULL,
  reason text NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_recommendations_rank_check CHECK (rank BETWEEN 1 AND 10),
  CONSTRAINT product_recommendations_score_check CHECK (score BETWEEN 0 AND 1),
  CONSTRAINT product_recommendations_not_self_check CHECK (product_id <> recommended_product_id)
);

CREATE UNIQUE INDEX product_recommendations_product_rank_uidx
  ON public.product_recommendations (product_id, rank);

CREATE UNIQUE INDEX product_recommendations_pair_uidx
  ON public.product_recommendations (product_id, recommended_product_id);

CREATE INDEX product_recommendations_recommended_id_idx
  ON public.product_recommendations (recommended_product_id);
