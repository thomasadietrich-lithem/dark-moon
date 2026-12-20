#!/bin/bash
# =============================================================================
#  deployer-pilotage.sh - LTH Studio - mise a jour du tableau de bord commun (pile lth-pilotage).
#  Lance par GitHub (.github/workflows/aws.yml de dark-moon), role lth-github-pilotage, APRES la pile de Moon Crown.
#  Le depot est public : rien de secret ne doit s'afficher.
# =============================================================================
set -euo pipefail
export AWS_PAGER="" AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-eu-west-3}"
ICI=$(cd "$(dirname "$0")" && pwd)
PILE=lth-pilotage
MODELE="$ICI/pilotage.yaml"
PORTAIL="$ICI/portail"
COMPTE=$(aws sts get-caller-identity --query Account --output text)
echo "::add-mask::$COMPTE"
ECHEC=0
ok() { echo "[ok] $*"; }
alerte() { echo "::error::$*"; ECHEC=1; }
sortie() { aws cloudformation describe-stacks --stack-name "$PILE" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text 2>/dev/null | sed 's/^None$//' || true; }
domaine() { aws lambda get-function-url-config --function-name "$1" --query FunctionUrl --output text 2>/dev/null | sed -E 's#^https://##; s#/$##'; }

MDP=$(aws ssm get-parameter --name /lth/pilotage/mot-de-passe --with-decryption --query Parameter.Value --output text 2>/dev/null || true)
[ -n "$MDP" ] || { echo "::error::Mot de passe introuvable (/lth/pilotage/mot-de-passe). Relancer installer.sh dans CloudShell."; exit 1; }
echo "::add-mask::$MDP"
CR=$(domaine caveroller-stats-etiquettes); MC=$(domaine mooncrown-stats-etiquettes)
[ -n "$CR" ] || { echo "::error::Fonction caveroller-stats-etiquettes introuvable (tableau de bord de Cave Roller pas en ligne ?)."; exit 1; }
[ -n "$MC" ] || { echo "::error::Fonction mooncrown-stats-etiquettes introuvable (la pile de Moon Crown doit passer avant)."; exit 1; }

# L'empreinte couvre le modele ET les reglages : un nouveau mot de passe repart aussi.
EMP=$( { sha256sum "$MODELE"; printf '%s' "$MDP" | sha256sum; echo "$CR $MC"; } | sha256sum | cut -d' ' -f1)
ETAT=$(aws cloudformation describe-stacks --stack-name "$PILE" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || echo ABSENTE)
case "$ETAT" in
  ROLLBACK_COMPLETE) echo "::error::La premiere creation avait echoue. Supprimer la pile $PILE dans la console CloudFormation, puis relancer."; exit 1 ;;
  *_IN_PROGRESS) echo "::error::La pile est en cours de changement ($ETAT). Relancer plus tard."; exit 1 ;;
esac
if [ "$ETAT" = ABSENTE ] || [ "$(sortie Empreinte)" != "$EMP" ]; then
  echo "[..] Tableau de bord commun : envoi du modele (${EMP:0:8}) ; la premiere fois, 10 a 15 minutes."
  if ! aws cloudformation deploy --template-file "$MODELE" --stack-name "$PILE" --tags projet=lth --no-fail-on-empty-changeset \
       --parameter-overrides "Empreinte=$EMP" "MotDePasse=$MDP" "EtiquettesCaveRoller=$CR" "EtiquettesMoonCrown=$MC" >/dev/null; then
    aws cloudformation describe-stack-events --stack-name "$PILE" --max-items 40 \
      --query "StackEvents[?contains(ResourceStatus,'FAILED')].[LogicalResourceId,ResourceStatusReason]" --output text || true
    echo "::error::Le modele du tableau de bord commun a ete refuse ; AWS est revenu a la version precedente."
    exit 1
  fi
  [ "$(sortie Empreinte)" = "$EMP" ] || { echo "::error::L'empreinte en ligne ne correspond pas."; exit 1; }
  ok "Modele en ligne et verifie"
else
  ok "Modele : deja en ligne, identique"
fi

SEAU=$(sortie DashboardBucketName)
for f in $(ls "$PORTAIL"); do
  m=$(md5sum "$PORTAIL/$f" | cut -d' ' -f1)
  e=$(aws s3api head-object --bucket "$SEAU" --key "$f" --query ETag --output text 2>/dev/null | tr -d '"' || true)
  [ "$m" = "$e" ] && { ok "Page $f : deja en ligne, identique"; continue; }
  case "$f" in *.html) t='text/html; charset=utf-8' ;; *.png) t='image/png' ;; *.svg) t='image/svg+xml' ;; *) t='application/octet-stream' ;; esac
  aws s3 cp "$PORTAIL/$f" "s3://$SEAU/$f" --content-type "$t" --cache-control no-store --only-show-errors
  ok "Page $f en ligne"
done

URL=$(sortie AdresseTableau)
c() { curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$@" || true; }
[ "$(c "$URL")" = 401 ] && ok "Ferme sans mot de passe" || alerte "Le tableau de bord commun repond sans mot de passe ?"
[ "$(c -u "lth:$MDP" "$URL")" = 200 ] && ok "S'ouvre avec le mot de passe" || alerte "Le tableau de bord commun ne s'ouvre pas avec le mot de passe."
for j in mooncrown caveroller; do
  r=$(c -u "lth:$MDP" "${URL}$j/data.json")
  if [ "$r" = 200 ]; then ok "Chiffres de $j lisibles"
  elif [ "$j" = caveroller ] && [ "$r" = 403 ]; then echo "::warning::Chiffres de Cave Roller pas encore lisibles : ils le seront apres la prochaine mise a jour AWS de Cave Roller."
  else alerte "Chiffres de $j : reponse $r (attendu 200)."; fi
done
{ echo "### Tableau de bord commun LTH"; echo "- Adresse : $URL (utilisateur lth)"; } >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
[ "$ECHEC" = 0 ] && echo "TABLEAU DE BORD COMMUN EN LIGNE ET VERIFIE : $URL" || exit 1
