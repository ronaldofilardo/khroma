-- F36.5: ciclo da licença no fechamento (2ª pro-rata ou 3ª+ cheia).
ALTER TABLE "closing_report_lines" ADD COLUMN "license_cycle" INTEGER;

ALTER TABLE "closing_report_lines"
  ADD CONSTRAINT "closing_report_lines_license_cycle_check"
  CHECK ("license_cycle" IS NULL OR "license_cycle" >= 2);
