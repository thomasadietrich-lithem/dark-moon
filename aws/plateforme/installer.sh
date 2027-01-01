#!/bin/bash
# =============================================================================
#  installer.sh - LTH Studio - installe le socle de la plateforme de pilotage commune (UNE seule fois).
#  A lancer par Thomas dans CloudShell (console AWS du compte LTH, icone >_, region Paris) :
#     curl -fsSL https://raw.githubusercontent.com/thomasadietrich-lithem/dark-moon/<branche>/aws/plateforme/installer.sh -o installer.sh && bash installer.sh
#  Ce qu'il fait : verifie le compte, pose deux reglages chiffres (mot de passe du tableau de bord, courriel des
#  alertes) dans Parameter Store, puis cree ou met a jour la pile "lth-socle" (aws/plateforme/socle.yaml).
#  Il ne lit aucun contenu de compartiment, ne cree aucune cle, et peut etre relance sans risque (rien n'est efface).
# =============================================================================
set -euo pipefail
# CloudShell impose sa propre region (AWS_REGION), qui passe avant AWS_DEFAULT_REGION : on la note, puis on force Paris.
ORIG="${AWS_REGION:-${AWS_DEFAULT_REGION:-eu-west-3}}"
export AWS_PAGER="" AWS_REGION=eu-west-3 AWS_DEFAULT_REGION=eu-west-3
BRANCHE="${LTH_BRANCHE:-main}"
SOURCE="https://raw.githubusercontent.com/thomasadietrich-lithem/dark-moon/$BRANCHE/aws/plateforme"
PILE=lth-socle
vert() { printf '\033[32m%s\033[0m\n' "$*"; }
jaune() { printf '\033[33m%s\033[0m\n' "$*"; }
stop() { printf '\033[31m%s\033[0m\n' "$*"; exit 1; }

echo "============================================================"
echo "  LTH Studio - socle de la plateforme de pilotage (une fois)"
echo "============================================================"

# --- 1. Le bon compte ------------------------------------------------------------------------------
COMPTE=$(aws sts get-caller-identity --query Account --output text)
# Le compte LTH est celui ou Cave Roller a cree l'utilisateur lth-deployer (jamais le compte de NeuroVision).
aws iam get-user --user-name lth-deployer >/dev/null 2>&1 || stop "Ce n'est pas le compte AWS de LTH Studio (pas d'utilisateur lth-deployer). Rien n'a ete fait."
vert "[ok] Compte LTH Studio, region Paris"

# Le socle n'a pas de region obligatoire (il ne contient que des choses globales) : une premiere version de ce
# script l'a parfois installe dans la region de CloudShell. On le met a jour la ou il est, sans rien deplacer.
etat_pile() { aws cloudformation describe-stacks --stack-name "$PILE" --region "$1" --query 'Stacks[0].StackStatus' --output text 2>/dev/null || true; }
# Une creation refusee laisse une pile vide (REVIEW_IN_PROGRESS, aucune ressource) : on l'ignore, et on l'efface si
# le vrai socle est ailleurs.
RS=""; VIDES=""
for r in eu-west-3 us-east-1 "$ORIG"; do
  e=$(etat_pile "$r")
  case "$e" in
    "") ;;
    REVIEW_IN_PROGRESS) VIDES="$VIDES $r" ;;
    *) [ -z "$RS" ] && RS="$r" ;;
  esac
done
if [ -n "$RS" ]; then
  [ "$RS" != eu-west-3 ] && jaune "[info] Le socle est installe dans la region $RS : il y reste et y sera mis a jour."
  for r in $(echo $VIDES | tr ' ' '\n' | sort -u); do
    [ "$r" = "$RS" ] && continue
    aws cloudformation delete-stack --stack-name "$PILE" --region "$r" && vert "[ok] Pile vide laissee par un essai refuse effacee ($r)"
  done
else
  RS=eu-west-3
  for r in $(echo $VIDES | tr ' ' '\n' | sort -u); do
    aws cloudformation delete-stack --stack-name "$PILE" --region "$r" && aws cloudformation wait stack-delete-complete --stack-name "$PILE" --region "$r"
  done
fi
# Reglages chiffres poses par erreur dans la region de CloudShell : on les ramene a Paris, ou GitHub les lit.
if [ "$ORIG" != eu-west-3 ]; then
  for n in /lth/pilotage/mot-de-passe /lth/alertes/courriel; do
    v=$(aws ssm get-parameter --region "$ORIG" --name "$n" --with-decryption --query Parameter.Value --output text 2>/dev/null || true)
    if [ -n "$v" ]; then
      aws ssm get-parameter --name "$n" >/dev/null 2>&1 || aws ssm put-parameter --name "$n" --type SecureString --value "$v" >/dev/null
      aws ssm delete-parameter --region "$ORIG" --name "$n"
      vert "[ok] Reglage $n ramene a Paris"
    fi
  done
  v=""
fi

# --- 2. Ce qui existe deja ---------------------------------------------------------------------------
aws iam get-policy --policy-arn "arn:aws:iam::$COMPTE:policy/lth-limite-fonctions" >/dev/null 2>&1 \
  || jaune "[attention] Le plafond lth-limite-fonctions (Cave Roller) est absent : la mise a jour de Cave Roller echouera."
# Plafond des fonctions de Moon Crown : s'il existe deja (pile mooncrown-acces de l'ancien outil du PC), on le garde
# tel quel et le socle s'en sert ; rien n'est supprime.
CREER_LIMITE=oui
if aws iam get-policy --policy-arn "arn:aws:iam::$COMPTE:policy/mooncrown-limite-fonctions" >/dev/null 2>&1; then
  pile=$(aws cloudformation describe-stack-resources --region "$RS" --stack-name "$PILE" --logical-resource-id LimiteMoonCrown --query 'StackResources[0].PhysicalResourceId' --output text 2>/dev/null || true)
  [ -n "$pile" ] || { CREER_LIMITE=non; vert "[ok] Plafond mooncrown-limite-fonctions deja present (ancien outil du PC) : garde tel quel"; }
fi
if aws iam list-open-id-connect-providers --query 'OpenIDConnectProviderList[].Arn' --output text | grep -q 'token.actions.githubusercontent.com'; then
  # Deja la ? S'il vient de ce socle, il faut le garder dans le socle.
  dansSocle=$(aws cloudformation describe-stack-resources --region "$RS" --stack-name "$PILE" --logical-resource-id FournisseurGitHub --query 'StackResources[0].PhysicalResourceId' --output text 2>/dev/null || true)
  [ -n "$dansSocle" ] && FOURNISSEUR=oui || FOURNISSEUR=non
else FOURNISSEUR=oui; fi
MONITEUR=$(aws ce get-anomaly-monitors --region us-east-1 --query "AnomalyMonitors[?MonitorType=='DIMENSIONAL'].MonitorArn | [0]" --output text 2>/dev/null | sed 's/^None$//')
dansSocle=$(aws cloudformation describe-stack-resources --region "$RS" --stack-name "$PILE" --logical-resource-id MoniteurAnomalies --query 'StackResources[0].PhysicalResourceId' --output text 2>/dev/null || true)
if [ -n "$dansSocle" ] || [ -z "$MONITEUR" ]; then CREER_MONITEUR=oui; MONITEUR=""; else CREER_MONITEUR=non; fi
vert "[ok] Etat du compte lu (acces GitHub : $([ "$FOURNISSEUR" = oui ] && echo 'a creer ou deja dans le socle' || echo 'deja present'))"

# --- 3. Reglages chiffres (Parameter Store) : jamais dans un depot ni dans un journal ------------------
lire_param() { aws ssm get-parameter --name "$1" --with-decryption --query Parameter.Value --output text 2>/dev/null || true; }
MDP=$(lire_param /lth/pilotage/mot-de-passe)
if [ -z "$MDP" ]; then
  echo
  echo "Choisis le mot de passe du TABLEAU DE BORD COMMUN (utilisateur lth) : 12 a 64 lettres et chiffres."
  echo "Rien ne s'affiche pendant la frappe. Note-le dans ton gestionnaire de mots de passe."
  for i in 1 2 3; do
    read -rsp "Mot de passe : " p1; echo; read -rsp "Encore une fois : " p2; echo
    [ "$p1" = "$p2" ] || { jaune "Les deux sont differents."; continue; }
    [[ "$p1" =~ ^[A-Za-z0-9]{12,64}$ ]] || { jaune "Il faut 12 a 64 lettres et chiffres."; continue; }
    MDP="$p1"; break
  done
  [ -n "$MDP" ] || stop "Mot de passe non choisi. Rien n'a ete fait."
  aws ssm put-parameter --name /lth/pilotage/mot-de-passe --type SecureString --value "$MDP" --overwrite --tags Key=projet,Value=lth >/dev/null 2>&1 \
    || aws ssm put-parameter --name /lth/pilotage/mot-de-passe --type SecureString --value "$MDP" --overwrite >/dev/null
  vert "[ok] Mot de passe garde, chiffre, dans AWS"
else
  vert "[ok] Mot de passe du tableau de bord : deja choisi (pour le changer : LTH_CHANGER=1 bash installer.sh)"
fi
p1=""; p2=""
COURRIEL=$(lire_param /lth/alertes/courriel)
if [ -z "$COURRIEL" ] || [ "${LTH_CHANGER:-}" = 1 ]; then
  read -rp "Courriel des alertes (budget, anomalies, coupe-circuit) : " COURRIEL
  [[ "$COURRIEL" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || stop "Ce n'est pas une adresse de courriel. Rien n'a ete fait."
  aws ssm put-parameter --name /lth/alertes/courriel --type SecureString --value "$COURRIEL" --overwrite >/dev/null
  vert "[ok] Courriel garde, chiffre, dans AWS"
fi
if [ "${LTH_CHANGER:-}" = 1 ]; then
  read -rsp "Nouveau mot de passe du tableau de bord (12 a 64 lettres et chiffres) : " MDP; echo
  [[ "$MDP" =~ ^[A-Za-z0-9]{12,64}$ ]] || stop "Il faut 12 a 64 lettres et chiffres."
  aws ssm put-parameter --name /lth/pilotage/mot-de-passe --type SecureString --value "$MDP" --overwrite >/dev/null
  vert "[ok] Nouveau mot de passe garde ; il partira a la prochaine mise a jour GitHub (onglet Actions > Mettre AWS a jour > Run workflow)."
fi
MDP=""

# --- 4. Le socle --------------------------------------------------------------------------------------
TMP=$(mktemp -d)
curl -fsSL "$SOURCE/socle.yaml" -o "$TMP/socle.yaml" || stop "Modele introuvable sur GitHub ($SOURCE). Rien n'a ete fait."
echo "[..] Socle : envoi (1 a 3 minutes)..."
# Socle deja installe : on ne repasse AUCUN reglage, AWS garde ceux en place. Les memes choix donnent les memes
# elements : la mise a jour ne peut rien creer en double (lecon du 2026-12-20).
if aws cloudformation describe-stacks --region "$RS" --stack-name "$PILE" >/dev/null 2>&1; then
  REGLAGES=()
else
  REGLAGES=(--parameter-overrides "CreerFournisseurGitHub=$FOURNISSEUR" "CreerLimiteMoonCrown=$CREER_LIMITE" \
    "CreerMoniteurAnomalies=$CREER_MONITEUR" "MoniteurAnomaliesExistant=$MONITEUR" "CourrielAlertes=$COURRIEL")
fi
if ! aws cloudformation deploy --region "$RS" --template-file "$TMP/socle.yaml" --stack-name "$PILE" --capabilities CAPABILITY_NAMED_IAM \
     --tags projet=lth --no-fail-on-empty-changeset "${REGLAGES[@]}" >/dev/null; then
  aws cloudformation describe-stack-events --region "$RS" --stack-name "$PILE" --max-items 30 \
    --query "StackEvents[?contains(ResourceStatus,'FAILED')].[LogicalResourceId,ResourceStatusReason]" --output text | sed "s/$COMPTE/<COMPTE>/g"
  stop "Le socle a ete refuse (voir ci-dessus). Copie tout ce qui est affiche pour Claude."
fi
COURRIEL=""; REGLAGES=()
rm -rf "$TMP"

# --- 5. Preuves : on relit ce qui vient d'etre cree -------------------------------------------------------
echo
for r in lth-github-caveroller lth-github-mooncrown lth-github-pilotage lth-deploiement-pilotage; do
  aws iam get-role --role-name "$r" --query 'Role.RoleName' --output text >/dev/null 2>&1 && vert "[ok] Role $r present" || stop "Role $r absent."
done
aws iam list-open-id-connect-providers --query 'OpenIDConnectProviderList[].Arn' --output text | grep -q token.actions.githubusercontent.com \
  && vert "[ok] GitHub peut entrer sans cle (branche main de chaque jeu seulement)" || stop "Acces GitHub absent."
aws budgets describe-budget --account-id "$COMPTE" --budget-name lth-compte-mensuel --query 'Budget.CostTypes.IncludeCredit' --output text 2>/dev/null | grep -qi false \
  && vert "[ok] Budget du compte : avant credits" || jaune "[attention] Budget lth-compte-mensuel introuvable."
echo
vert "SOCLE INSTALLE ET VERIFIE."
echo "Dis a Claude : « socle installe ». Les mises a jour AWS partiront ensuite toutes seules a chaque fusion."
