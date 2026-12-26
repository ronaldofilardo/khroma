-- Rate limit persistido no PostgreSQL para rotas críticas em serverless (multi-instância).
-- Sem PII: armazena apenas chave opaca (ex.: login:ip:<hash/ip>) e contador da janela.

CREATE TABLE "rate_limit_buckets" (
  "key" VARCHAR(180) NOT NULL,
  "hits" INTEGER NOT NULL DEFAULT 1,
  "window_ends_at" TIMESTAMPTZ(3) NOT NULL,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "rate_limit_buckets_window_ends_at_idx" ON "rate_limit_buckets" ("window_ends_at");

-- Função atômica de consumo de janela fixa no PostgreSQL.
-- Compatível com pooler PgBouncer em modo transaction e segura contra corrida.
CREATE OR REPLACE FUNCTION public.consume_rate_limit_bucket(
  p_key VARCHAR(180),
  p_limit INTEGER,
  p_window_ms INTEGER
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now TIMESTAMPTZ(3) := CURRENT_TIMESTAMP;
  v_window_end TIMESTAMPTZ(3) := v_now + (GREATEST(p_window_ms, 1000) || ' milliseconds')::INTERVAL;
  v_hits INTEGER;
  v_ends_at TIMESTAMPTZ(3);
BEGIN
  IF p_key IS NULL OR btrim(p_key) = '' OR p_limit < 1 THEN
    RETURN QUERY SELECT false, 0, 60;
    RETURN;
  END IF;

  INSERT INTO "rate_limit_buckets" ("key", "hits", "window_ends_at", "updated_at")
  VALUES (p_key, 1, v_window_end, v_now)
  ON CONFLICT ("key") DO UPDATE SET
    "hits" = CASE
      WHEN "rate_limit_buckets"."window_ends_at" <= v_now THEN 1
      ELSE "rate_limit_buckets"."hits" + 1
    END,
    "window_ends_at" = CASE
      WHEN "rate_limit_buckets"."window_ends_at" <= v_now THEN v_window_end
      ELSE "rate_limit_buckets"."window_ends_at"
    END,
    "updated_at" = v_now
  RETURNING "hits", "window_ends_at" INTO v_hits, v_ends_at;

  IF v_hits > p_limit THEN
    RETURN QUERY SELECT
      false,
      0,
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_ends_at - v_now)))::INTEGER);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, GREATEST(0, p_limit - v_hits), 0;
END;
$$;
