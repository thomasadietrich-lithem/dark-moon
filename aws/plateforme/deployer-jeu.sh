#!/bin/bash
# =============================================================================
#  deployer-jeu.sh - LTH Studio - mise a jour AWS d'UN jeu, identique pour Cave Roller et Moon Crown.
#  Lance par GitHub (.github/workflows/aws-jeu.yml du depot dark-moon) apres chaque fusion sur main,
#  avec le role du jeu (lth-github-<jeu>). Reprend TOUT_DEPLOYER.ps1 : ce qui est identique ne repart pas,
#  puis tout est verifie en ligne.
#     bash deployer-jeu.sh <chemin de aws/jeu.json du jeu>
#  Le depot est public : rien de secret ne doit s'afficher (numero de compte et reglages masques).
# =============================================================================
set -euo pipefail
export AWS_PAGER="" AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-eu-west-3}"
CONF="$1"
c() { jq -r "$1 // empty" "$CONF"; }
JEU=$(c .jeu); PILE=$(c .pile); MODELE=$(c .modele); PAGE=$(c .page); RECEPTION=$(c .reception); BILAN=$(c .bilan)
ADRESSE=$(c .sortieAdresse); VERIF=$(c .verification); RESERVE=$(c .reserve); AVANT=$(c .avant)
[ -n "$JEU" ] && [ -n "$PILE" ] && [ -f "$MODELE" ] || { echo "::error::Configuration incomplete : $CONF"; exit 1; }

COMPTE=$(aws sts get-caller-identity --query Account --output text)
echo "::add-mask::$COMPTE"
ok() { echo "[ok] $*"; }
info() { echo "[..] $*"; }
alerte() { echo "::error::$*"; ECHEC=1; }
ECHEC=0
sortie() { aws cloudformation describe-stacks --stack-name "$PILE" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text 2>/dev/null | sed 's/^None$//' || true; }
code_http() { curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$@" || true; }

echo "=== $(c .nom) : mise a jour AWS (pile $PILE) ==="
[ -n "$AVANT" ] && { info "Preparation : $AVANT"; bash -c "$AVANT"; }

# --- 1. Ce qui differe de ce qui est en ligne ------------------------------------------------------
EMP=$(sha256sum "$MODELE" | cut -d' ' -f1)
ETAT=$(aws cloudformation describe-stacks --stack-name "$PILE" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo ABSENTE)
case "$ETAT" in
  ABSENTE) PREMIERE=1; info "Premiere mise en ligne : tout sera cree (10 a 15 minutes)." ;;
  ROLLBACK_COMPLETE) echo "::error::La premiere creation avait echoue (ROLLBACK_COMPLETE). Supprimer la pile $PILE dans la console CloudFormation, puis relancer."; exit 1 ;;
  *_IN_PROGRESS) echo "::error::La pile est en cours de changement ($ETAT). Relancer plus tard."; exit 1 ;;
  *) PREMIERE=0 ;;
esac

# Reglages gardes dans AWS (Parameter Store, chiffres) : jamais dans le depot ni dans le journal.
REGLAGES=()
for p in $(jq -r '.reglages // {} | keys[]' "$CONF"); do
  chemin=$(jq -r ".reglages[\"$p\"]" "$CONF")
  v=$(aws ssm get-parameter --name "$chemin" --with-decryption --query Parameter.Value --output text 2>/dev/null || true)
  if [ -n "$v" ]; then echo "::add-mask::$v"; REGLAGES+=("$p=$v"); fi
done

# Appels simultanes reserves (plafond de la facture) : seulement si le compte en a assez.
if [ -n "$RESERVE" ]; then
  QUOTA=$(aws lambda get-account-settings --query AccountLimit.ConcurrentExecutions --output text)
  [ "$QUOTA" -ge 100 ] || RESERVE=0
  REGLAGES+=("MaxConcurrency=$RESERVE")
fi

if [ "$PREMIERE" = 1 ] || [ "$(sortie Empreinte)" != "$EMP" ]; then
  info "Modele AWS : envoi (${EMP:0:8})"
  if ! aws cloudformation deploy --template-file "$MODELE" --stack-name "$PILE" --capabilities CAPABILITY_IAM \
       --tags "projet=$JEU" --no-fail-on-empty-changeset --parameter-overrides "Empreinte=$EMP" "${REGLAGES[@]}" >/dev/null; then
    aws cloudformation describe-stack-events --stack-name "$PILE" --max-items 40 \
      --query "StackEvents[?contains(ResourceStatus,'FAILED')].[LogicalResourceId,ResourceStatusReason]" --output text || true
    echo "::error::Le modele AWS a ete refuse. AWS est revenu a la version precedente ; la page n'a PAS ete envoyee."
    exit 1
  fi
  [ "$(sortie Empreinte)" = "$EMP" ] || { echo "::error::L'empreinte en ligne ne correspond pas au modele envoye."; exit 1; }
  ok "Modele AWS en ligne et verifie (empreinte identique)"
else
  ok "Modele AWS : deja en ligne, identique"
fi
REGLAGES=()

# --- 2. Page du tableau de bord du jeu : seulement les fichiers qui ont change -------------------
SEAU=$(sortie DashboardBucketName)
[ -n "$SEAU" ] || { echo "::error::Seau du tableau de bord introuvable dans la pile."; exit 1; }
for f in $(jq -r '.fichiers[]' "$CONF"); do
  local_md5=$(md5sum "$PAGE/$f" | cut -d' ' -f1)
  en_ligne=$(aws s3api head-object --bucket "$SEAU" --key "$f" --query ETag --output text 2>/dev/null | tr -d '"' || true)
  if [ "$local_md5" = "$en_ligne" ]; then ok "Page $f : deja en ligne, identique"; continue; fi
  case "$f" in *.html) t='text/html; charset=utf-8' ;; *.json) t='application/json; charset=utf-8' ;; *.png) t='image/png' ;; *) t='application/octet-stream' ;; esac
  aws s3 cp "$PAGE/$f" "s3://$SEAU/$f" --content-type "$t" --cache-control no-store --only-show-errors
  [ "$(aws s3api head-object --bucket "$SEAU" --key "$f" --query ETag --output text | tr -d '"')" = "$local_md5" ] || { echo "::error::$f en ligne ne correspond pas au fichier envoye."; exit 1; }
  ok "Page $f en ligne et verifiee"
done

# --- 3. Coupe-circuit : s'il a ferme la reception, on le dit et on rouvre -------------------------
if [ "$(aws lambda get-function-concurrency --function-name "$RECEPTION" --query ReservedConcurrentExecutions --output text 2>/dev/null)" = "0" ]; then
  echo "::warning::La reception des statistiques etait FERMEE par le coupe-circuit (trop d'appels). Elle est rouverte."
  if [ -n "$RESERVE" ] && [ "$RESERVE" -gt 0 ]; then aws lambda put-function-concurrency --function-name "$RECEPTION" --reserved-concurrent-executions "$RESERVE" >/dev/null
  else aws lambda delete-function-concurrency --function-name "$RECEPTION"; fi
  ok "Reception rouverte"
fi

# --- 4. Recalcul des chiffres, puis verification vue de l'exterieur --------------------------------
if aws lambda invoke --function-name "$BILAN" /tmp/bilan.json --query StatusCode --output text >/dev/null; then ok "Chiffres recalcules : $(head -c 300 /tmp/bilan.json)"
else echo "::warning::Le recalcul des chiffres n'a pas marche ; il repassera dans 10 minutes."; fi

URL=$(sortie "$ADRESSE")
PAGE_URL=$(sortie DashboardUrl)
if [ "$VERIF" = "cloudfront" ]; then
  # Reception derriere CloudFront : un faux envoi du jeu (marque essai, ecarte du tableau de bord), puis un autre site.
  [ "$(code_http "$URL")" = 405 ] && ok "Reception : refuse une simple visite" || alerte "Reception : une simple visite n'a pas recu 405."
  corps='{"device":"verification-deploiement","version":"github","platform":"outil","build":"demo","lang":"fr","events":[{"e":"verification","run":"deploiement","t":'$(date +%s000)',"test":true}]}'
  sha=$(printf '%s' "$corps" | sha256sum | cut -d' ' -f1)
  r=0; for i in 1 2 3 4 5 6; do
    r=$(code_http -X POST -H "Origin: https://thomasadietrich-lithem.github.io" -H "x-amz-content-sha256: $sha" -H 'content-type: text/plain' --data-binary "$corps" "$URL")
    [ "$r" = 204 ] && break; sleep 20
  done
  [ "$r" = 204 ] && ok "Reception : un envoi d'essai du jeu est bien arrive" || alerte "Reception : l'envoi d'essai a recu $r (attendu 204)."
  r=$(code_http -X POST -H "Origin: https://exemple.invalid" -H "x-amz-content-sha256: $sha" -H 'content-type: text/plain' --data-binary "$corps" "$URL")
  [ "$r" = 403 ] && ok "Reception : refuse un envoi venu d'un autre site" || alerte "Reception : un autre site a recu $r (attendu 403)."
elif [ -n "$URL" ]; then
  [ "$(code_http "$URL")" = 405 ] && ok "Reception : repond et refuse une simple visite" || alerte "Reception : reponse inattendue a une simple visite."
fi
if [ -n "$PAGE_URL" ]; then
  [ "$(code_http "$PAGE_URL")" = 401 ] && ok "Tableau de bord du jeu : ferme sans mot de passe" || alerte "Tableau de bord du jeu : ouvert sans mot de passe ?"
fi

{
  echo "### $(c .nom) : AWS a jour"
  echo "- Modele : \`${EMP:0:8}\`"
  [ -n "$URL" ] && echo "- Adresse de reception des statistiques : $URL"
  [ "$ECHEC" = 0 ] && echo "- Toutes les verifications en ligne sont passees." || echo "- **Une verification a echoue** : voir le journal."
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
[ -n "$URL" ] && echo "ADRESSE DE RECEPTION (a mettre dans le jeu) : $URL"
[ "$ECHEC" = 0 ] && echo "TOUT EST EN LIGNE ET VERIFIE." || { echo "EN LIGNE, MAIS UNE VERIFICATION A ECHOUE."; exit 1; }
