#!/usr/bin/env bash
# STE-DEV: portão de verificação. Uso: scripts/verificar.sh [--trilha sistema|landing]
# Falha (exit 1) se qualquer checagem obrigatória falhar. Sem falso verde (R-27).
set -uo pipefail

TRILHA="sistema"
while [ $# -gt 0 ]; do
  case "$1" in
    --trilha) TRILHA="${2:-}"; shift 2 ;;
    *) echo "Uso: $0 [--trilha sistema|landing]"; exit 2 ;;
  esac
done
case "$TRILHA" in sistema|landing) ;; *) echo "Trilha inválida: $TRILHA (use sistema ou landing)"; exit 2 ;; esac

ERRORS=0
WARNINGS=0
fail() { echo "❌ $1"; ERRORS=$((ERRORS + 1)); }
warn() { echo "⚠️  $1"; WARNINGS=$((WARNINGS + 1)); }
ok()   { echo "✅ $1"; }

if command -v pnpm >/dev/null 2>&1; then RUN="pnpm"; EXEC="pnpm exec"; else RUN="npx"; EXEC="npx"; fi
has_script() { node -e "process.exit(((require('./package.json').scripts||{})['$1'])?0:1)" 2>/dev/null; }
any_exists() { for path in "$@"; do compgen -G "$path" >/dev/null && return 0; done; return 1; }
EXCLUDES=(--exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude-dir=dist --exclude-dir=build --exclude-dir=coverage)

echo "=========================================="
echo " STE-DEV: Verificação (trilha: $TRILHA)"
echo "=========================================="

if [ ! -f package.json ]; then
  fail "package.json ausente: rode a verificação na raiz do projeto."
  echo "Resultado: $ERRORS erro(s)."; exit 1
fi

echo "[1] R-14 arquivos de aprovação manual"
if find . -path ./node_modules -prune -o \( -name "BUILD_APPROVAL_*.md" -o -name "TEST_APPROVAL_*.md" \) -print | grep -q .; then
  fail "[R-14] Arquivos de aprovação manual encontrados."
else ok "R-14"; fi

echo "[2] R-11 gerenciador canônico"
if [ -f package-lock.json ] || [ -f yarn.lock ]; then fail "[R-11] package-lock.json/yarn.lock presente. Use pnpm-lock.yaml."
elif [ ! -f pnpm-lock.yaml ]; then warn "[R-11] pnpm-lock.yaml ausente (rode pnpm install)."
else ok "R-11"; fi

echo "[3] R-31 segredo em variável de cliente"
if grep -rEn "(NEXT_PUBLIC|VITE|PUBLIC)_[A-Z0-9_]*(SECRET|PRIVATE|WEBHOOK|SK_LIVE|SERVICE_ROLE|PASSWORD)" "${EXCLUDES[@]}" --exclude=verificar.sh --exclude=verificar.ps1 . ; then
  fail "[R-31] Variável pública com nome de segredo. Mova para o servidor."
else ok "R-31"; fi

echo "[4] R-29 diálogos nativos"
if [ -d src ] && grep -rEn "(^|[^.A-Za-z0-9_])(window\.)?(alert|confirm|prompt)\(" --include=*.ts --include=*.tsx --include=*.js --include=*.jsx src; then
  fail "[R-29] alert/confirm/prompt nativo. Use AlertDialog ou feedback inline."
else ok "R-29"; fi

echo "[5] Tipos (TypeScript estrito)"
if $EXEC tsc --noEmit; then ok "tsc"; else fail "tsc --noEmit falhou."; fi

echo "[6] Lint"
if has_script lint; then if $RUN lint; then ok "lint"; else fail "lint falhou."; fi
else fail "Script 'lint' ausente em package.json."; fi

echo "[7] Testes"
if has_script test; then if $RUN test; then ok "test"; else fail "Testes falharam."; fi
else fail "Script 'test' ausente em package.json."; fi

echo "[7b] R-48 código morto"
if has_script deadcode; then if $RUN deadcode; then ok "knip"; else warn "[R-48] knip encontrou código ou dependência órfã."; fi
else warn "Script 'deadcode' ausente."; fi

if [ "$TRILHA" = "landing" ]; then
  echo "[8] Landing: build de produção"
  if has_script build; then if $RUN build; then ok "build"; else fail "build falhou."; fi
  else fail "Script 'build' ausente."; fi

  echo "[9] Landing: SEO base (robots e sitemap)"
  if any_exists "src/app/robots.*" "public/robots.txt"; then ok "robots"; else fail "robots.txt/robots.ts ausente."; fi
  if any_exists "src/app/sitemap.*" "public/sitemap.xml"; then ok "sitemap"; else fail "sitemap.xml/sitemap.ts ausente."; fi

  echo "[10] Landing: lang e política de privacidade"
  if [ -d src/app ] && grep -rEq 'lang=["{]' src/app --include=layout.tsx; then ok "lang"; else warn "Atributo lang não encontrado em layout.tsx."; fi
  if any_exists "src/app/privacidade" "src/app/privacy"; then ok "privacidade"; else warn "Página de política de privacidade ausente."; fi
fi

echo "[C] R-38 conformidade (heurísticas; checklist completa em references/conformidade-lgpd.md)"
if [ -d src ]; then
  if grep -rEl "googletagmanager|gtag\(|fbq\(|hotjar|clarity\.ms|connect\.facebook\.net|analytics\.js" "${EXCLUDES[@]}" src >/dev/null 2>&1; then
    if grep -rEiql "consent|consentimento|cookie" src; then warn "[CF-03] Rastreador detectado. Confirme que só carrega após opt-in e que existe botão Recusar."
    else fail "[CF-03] Rastreador detectado sem nenhum código de consentimento."; fi
  else ok "CF-03 (nenhum rastreador detectado)"; fi
  any_exists "src/app/termos" "src/app/terms" || warn "[CF-01] Página de termos de uso não encontrada."
fi

echo "[G] R-41 a R-46 segurança de aplicação (heurísticas; checklist em references/seguranca-app.md)"
if [ -d src ]; then
  Q="'"
  SB_INC=(--include=*.ts --include=*.tsx --include=*.js --include=*.jsx)
  SB_EXC=(--exclude=*.test.* --exclude=*.spec.* --exclude-dir=mocks --exclude-dir=mock --exclude-dir=fixtures --exclude-dir=__tests__)

  CRED_RE="(^|[^A-Za-z0-9_-])(PASSWORD|PASSWD|SECRET|API_?KEY|APIKEY)[[:space:]]*[:=][[:space:]]*[${Q}\"][^${Q}\"]{8,}[${Q}\"]"
  CRED=$(grep -rEin "$CRED_RE" "${SB_INC[@]}" "${SB_EXC[@]}" src 2>/dev/null | grep -Ev "process\.env|placeholder|[Ee]xample|schema|z\." || true)
  if [ -n "$CRED" ]; then echo "$CRED"; fail "[R-43] Credencial literal no código (SB-22). Mova para variável de servidor ou cofre."
  else ok "R-43 (sem credencial literal)"; fi

  CORS_RE="origin:[[:space:]]*([${Q}]?\*[${Q}]?|true)|Access-Control-Allow-Origin:[[:space:]]*\*"
  CORS=$(grep -rEin "$CORS_RE" "${SB_INC[@]}" "${SB_EXC[@]}" src 2>/dev/null || true)
  if [ -n "$CORS" ]; then echo "$CORS"; warn "[R-42] CORS aberto detectado (SB-13). Allowlist de origens deve estar em docs/ste-dev.md."
  else ok "R-42 (sem CORS aberto detectado)"; fi

  LONG_TOKEN=$(grep -rhoE "expiresIn:[[:space:]]*[${Q}\"][0-9]+[dwy][${Q}\"]" "${SB_INC[@]}" "${SB_EXC[@]}" src 2>/dev/null |
    grep -oE "[0-9]+[dwy]" | awk '{
      n = substr($0, 1, length($0) - 1) + 0; u = substr($0, length($0), 1);
      if (u == "y" || (u == "w" && n >= 2) || (u == "d" && n >= 8)) print $0
    }' | sort -u || true)
  if [ -n "$LONG_TOKEN" ]; then echo "expiresIn: $LONG_TOKEN"; warn "[R-41] Expiração longa detectada (SB-04). Sessão deve durar 15 a 60 minutos; longa só como refresh com rotação."
  else ok "R-41 (sem expiração longa detectada)"; fi

  WEAK=$(grep -rEin "createHash\([${Q}\"](md5|sha1)[${Q}\"]" "${SB_INC[@]}" "${SB_EXC[@]}" src 2>/dev/null |
    grep -Ei "auth|login|password|senha|credential|session" | grep -Eiv "gravatar|etag|cache|checksum" || true)
  if [ -n "$WEAK" ]; then echo "$WEAK"; fail "[R-41] md5/sha1 em arquivo de autenticação (SB-03). Use argon2id, bcrypt ou pbkdf2."
  else ok "R-41 (sem hash fraco em autenticação)"; fi

  if [ -f docs/ste-dev.md ]; then
    if grep -q "script_audit" docs/ste-dev.md; then ok "R-45 (script_audit declarado)"
    else warn "[R-45] script_audit não declarado em docs/ste-dev.md (SCA, SB-24)."; fi
  fi
fi

if [ "$TRILHA" = "sistema" ] && [ -d prisma ]; then
  echo "[8] Sistema: RLS nas migrations (R-24)"
  if grep -rEqi "tenant_?id|organization_id" prisma/schema.prisma 2>/dev/null; then
    if grep -rqi "ROW LEVEL SECURITY" prisma/migrations 2>/dev/null; then ok "R-24"
    elif grep -qE "R-24 *\| *N/A" docs/ste-dev.md 2>/dev/null; then warn "R-24 declarado N/A em docs/ste-dev.md."
    else fail "[R-24] schema com coluna de tenant sem ENABLE ROW LEVEL SECURITY nas migrations."; fi
  else ok "R-24 (sem tenant no schema)"; fi
fi

if [ "$TRILHA" = "sistema" ]; then
  echo "[S] R-39 posse/IDOR e R-40 conexões (heurísticas; detalhe em references/acesso-conexoes.md)"
  if [ -d src ]; then
    BARE=$(grep -rEn "(findUnique|findFirst|update|delete)\(\{ *where: *\{ *id *(:|\})" --include=*.ts --include=*.tsx src 2>/dev/null | grep -Ei "server/|api/|action" | grep -viE "owner|userId|tenant" || true)
    if [ -n "$BARE" ]; then echo "$BARE"; warn "[R-39] Consulta só por id em camada de servidor. Confirme filtro de dono e tenant."; else ok "R-39 (nenhuma consulta nua por id detectada)"; fi
    CLIENTS=$(grep -rEl "new PrismaClient\(" "${EXCLUDES[@]}" src 2>/dev/null | grep -v "lib/prisma" || true)
    if [ -n "$CLIENTS" ]; then echo "$CLIENTS"; fail "[R-40] new PrismaClient() fora de lib/prisma. Use o singleton."; else ok "R-40 (cliente único)"; fi
  fi
  if [ -f prisma/schema.prisma ]; then
    if grep -En "id +Int +@id +@default\(autoincrement\(\)\)|id +BigInt +@id +@default\(autoincrement\(\)\)" prisma/schema.prisma; then
      warn "[R-39] ID sequencial no schema. Entidades expostas por rota devem usar UUID."
    else ok "R-39 (sem autoincrement como id)"; fi
    if grep -rEqi "pgbouncer=true|connection_limit|prisma://|pooler|DIRECT_URL|directUrl" prisma/schema.prisma .env.example docs/ste-dev.md 2>/dev/null; then ok "R-40 (pooler/limite declarado)"
    else warn "[R-40] Nenhum sinal de pooler, limite de conexões ou directUrl. Se o deploy é serverless, configure."; fi
  fi
fi

echo "=========================================="
if [ "$ERRORS" -gt 0 ]; then
  echo " STE-DEV: FALHOU ($ERRORS erro(s), $WARNINGS aviso(s))"
  exit 1
fi
echo " STE-DEV: VERDE ($WARNINGS aviso(s))"
