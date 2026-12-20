#!/bin/bash
# =============================================================================
#  audit_lth.sh - LTH Studio - inventaire AWS en LECTURE SEULE (securite et couts)
#  A lancer par Thomas dans CloudShell (console AWS, icone >_), region Paris :
#     bash audit_lth.sh
#  Ne fait que des list-*, describe-* et get-*. Ne lit aucun contenu de compartiment.
#  Masque les adresses e-mail et le numero de compte. Cout : quelques centimes (Cost Explorer).
#  Produit audit_lth_<date>.tar.gz a telecharger (Actions > Download file) et a donner a Claude.
# =============================================================================
export AWS_PAGER=""
R=eu-west-3
D="audit_lth_$(date +%Y%m%d_%H%M)"
mkdir -p "$D"
COMPTE=$(aws sts get-caller-identity --query Account --output text)
masquer() { sed -E -e "s/$COMPTE/<COMPTE>/g" -e 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/<EMAIL>/g'; }
lire() { local nom="$1"; shift; echo "== $nom"; { echo "\$ $*"; "$@" 2>&1; } | masquer > "$D/$nom.txt"; }

DEBUT=$(date -d "$(date +%Y-%m-01) -2 month" +%Y-%m-%d); FIN=$(date -d tomorrow +%Y-%m-%d)

# --- Couts : 3 mois, AVANT credits (type de ligne Usage), par service et par type d'usage --------------
lire couts_par_service aws ce get-cost-and-usage --time-period Start=$DEBUT,End=$FIN --granularity MONTHLY \
  --metrics UnblendedCost --filter '{"Dimensions":{"Key":"RECORD_TYPE","Values":["Usage"]}}' \
  --group-by Type=DIMENSION,Key=SERVICE --output table
lire couts_par_usage aws ce get-cost-and-usage --time-period Start=$DEBUT,End=$FIN --granularity MONTHLY \
  --metrics UnblendedCost UsageQuantity --filter '{"Dimensions":{"Key":"RECORD_TYPE","Values":["Usage"]}}' \
  --group-by Type=DIMENSION,Key=USAGE_TYPE --output table
lire couts_credits aws ce get-cost-and-usage --time-period Start=$DEBUT,End=$FIN --granularity MONTHLY \
  --metrics UnblendedCost --group-by Type=DIMENSION,Key=RECORD_TYPE --output table

# --- Portes d'entree : distributions, pare-feux, fonctions --------------------------------------------
lire cloudfront_distributions aws cloudfront list-distributions --query 'DistributionList.Items[].{Id:Id,Nom:Comment,Domaine:DomainName,Etat:Status,WAF:WebACLId,Prix:PriceClass,Origines:Origins.Items[].DomainName,Chemins:CacheBehaviors.Items[].{Chemin:PathPattern,Cache:CachePolicyId,Fonctions:FunctionAssociations.Items[].FunctionARN,Entetes:ResponseHeadersPolicyId},DefautEntetes:DefaultCacheBehavior.ResponseHeadersPolicyId}' --output json
for id in $(aws cloudfront list-distributions --query 'DistributionList.Items[].Id' --output text); do
  lire "cloudfront_etiquettes_$id" aws cloudfront list-tags-for-resource --resource "arn:aws:cloudfront::$COMPTE:distribution/$id"
done
lire waf_cloudfront aws wafv2 list-web-acls --scope CLOUDFRONT --region us-east-1 --output json
lire waf_paris aws wafv2 list-web-acls --scope REGIONAL --region $R --output json
lire lambda_compte aws lambda get-account-settings --region $R --query 'AccountLimit.[ConcurrentExecutions,UnreservedConcurrentExecutions]' --output text
lire lambda_fonctions aws lambda list-functions --region $R --query 'Functions[].[FunctionName,Runtime,MemorySize,Timeout]' --output text
for f in $(aws lambda list-functions --region $R --query 'Functions[].FunctionName' --output text); do
  lire "lambda_${f}_plafond" aws lambda get-function-concurrency --region $R --function-name "$f"
  lire "lambda_${f}_url" aws lambda list-function-url-configs --region $R --function-name "$f" --query 'FunctionUrlConfigs[].[FunctionUrl,AuthType]' --output text
done
lire apigateway_http aws apigatewayv2 get-apis --region $R --query 'Items[].[Name,ApiEndpoint]' --output text
lire dynamodb aws dynamodb list-tables --region $R

# --- Stockage ---------------------------------------------------------------------------------------
lire s3_blocage_compte aws s3control get-public-access-block --account-id $COMPTE
for b in $(aws s3api list-buckets --query 'Buckets[].Name' --output text); do
  lire "s3_${b}_blocage" aws s3api get-public-access-block --bucket "$b"
  lire "s3_${b}_public" aws s3api get-bucket-policy-status --bucket "$b"
done
lire access_analyzer aws accessanalyzer list-analyzers --region $R --query 'analyzers[].[name,type,status]' --output text

# --- Alertes : budgets, sujets SNS, alarmes, anomalies -----------------------------------------------
lire budgets aws budgets describe-budgets --account-id $COMPTE --query 'Budgets[].{Nom:BudgetName,Montant:BudgetLimit.Amount,Reel:CalculatedSpend.ActualSpend.Amount,Credits:CostTypes.IncludeCredit}' --output json
for n in $(aws budgets describe-budgets --account-id $COMPTE --query 'Budgets[].BudgetName' --output text); do
  lire "budget_${n}_alertes" aws budgets describe-notifications-for-budget --account-id $COMPTE --budget-name "$n"
  for t in 10 50 80 100; do
    aws budgets describe-subscribers-for-notification --account-id $COMPTE --budget-name "$n" \
      --notification "NotificationType=ACTUAL,ComparisonOperator=GREATER_THAN,Threshold=$t,ThresholdType=PERCENTAGE" 2>/dev/null \
      | masquer >> "$D/budget_${n}_destinataires.txt"
  done
done
lire sns_paris aws sns list-topics --region $R
lire sns_virginie aws sns list-topics --region us-east-1
for t in $(aws sns list-topics --region $R --query 'Topics[].TopicArn' --output text); do
  lire "sns_$(basename $t)_abonnes" aws sns list-subscriptions-by-topic --region $R --topic-arn "$t" --query 'Subscriptions[].[Protocol,Endpoint,SubscriptionArn]' --output text
done
lire alarmes aws cloudwatch describe-alarms --region $R --query 'MetricAlarms[].[AlarmName,StateValue,Threshold,Period,join(`,`,AlarmActions)]' --output text
lire anomalies_moniteurs aws ce get-anomaly-monitors --query 'AnomalyMonitors[].[MonitorName,MonitorType]' --output text
lire anomalies_abonnements aws ce get-anomaly-subscriptions --query 'AnomalySubscriptions[].{Nom:SubscriptionName,Seuil:ThresholdExpression,Dest:Subscribers}' --output json
lire sms_plafond aws sns get-sms-attributes --region $R --attributes MonthlySpendLimit

# --- Piles et acces ---------------------------------------------------------------------------------
lire piles aws cloudformation list-stacks --region $R --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE UPDATE_ROLLBACK_COMPLETE ROLLBACK_COMPLETE --query 'StackSummaries[].[StackName,StackStatus,LastUpdatedTime]' --output text
lire iam_utilisateurs aws iam list-users --query 'Users[].[UserName,CreateDate,PasswordLastUsed]' --output text
for u in $(aws iam list-users --query 'Users[].UserName' --output text); do
  lire "iam_${u}_mfa" aws iam list-mfa-devices --user-name "$u" --query 'MFADevices[].EnableDate' --output text
  lire "iam_${u}_cles" aws iam list-access-keys --user-name "$u" --query 'AccessKeyMetadata[].[Status,CreateDate]' --output text
done
lire iam_roles_lth aws iam list-roles --query 'Roles[?starts_with(RoleName,`lth-`)].[RoleName,CreateDate]' --output text
lire iam_racine aws iam get-account-summary --query 'SummaryMap.[AccountMFAEnabled,AccountAccessKeysPresent]' --output text

tar czf "$D.tar.gz" "$D"
echo
echo "TERMINE : $D.tar.gz  (Actions > Download file, puis donne-le a Claude)"
