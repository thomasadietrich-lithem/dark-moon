# =============================================================================
#  INSTALLER_ACCES.ps1 - Moon Crown (LTH Studio) - a lancer UNE SEULE FOIS (20/12/2026)
#  Cree l'acces de mise en ligne propre a Moon Crown (pile "mooncrown-acces") :
#   - role "lth-deploiement-mooncrown" : limite aux ressources "mooncrown-*", 1 heure a la fois,
#     pris seulement par lth-deployer avec le code du telephone (le meme que pour Cave Roller) ;
#   - plafond de droits "mooncrown-limite-fonctions" sur toutes les fonctions de Moon Crown.
#  Ne touche a rien de Cave Roller. Le compte root sert une derniere fois : connexion par le navigateur,
#  deconnexion a la fin. Peut etre relance sans risque.
#  Messages sans accents : PowerShell 5.1 les lirait mal.
# =============================================================================
$NomOutil = 'ACCES'
. (Join-Path $PSScriptRoot 'commun.ps1')
$Root = 'lth'      # profil du compte root (connexion par le navigateur)
$PileAcces = 'mooncrown-acces'

function Aws-Root([string[]]$Arguments, [string]$Sortie = 'json') {
    $errFic = Join-Path $Tmp 'root_err.txt'
    Remove-Item -Path $errFic -ErrorAction SilentlyContinue
    $ancien = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { $out = & aws @Arguments --profile $Root --region $Region --output $Sortie 2> $errFic; $code = $LASTEXITCODE } finally { $ErrorActionPreference = $ancien }
    $err = ''; if (Test-Path $errFic) { $err = [string](Get-Content -Raw -Path $errFic) }
    [pscustomobject]@{ Code = $code; Texte = (($out | ForEach-Object { "$_" }) -join "`n"); Erreur = $err }
}
function Deconnecter { & aws logout --profile $Root 2>$null | Out-Null }

Ecrire '============================================================' 'Cyan'
Ecrire '  Moon Crown - installation de l''acces de mise en ligne (une seule fois)' 'Cyan'
Ecrire '============================================================' 'Cyan'
Noter 'debut'
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) { Arreter 'AWS CLI introuvable sur ce PC.' }

try {
    Etape '1/3  Connexion au compte root (navigateur)'
    Ecrire 'Le navigateur s''ouvre : connecte-toi au compte AWS de LTH (adresse du compte, mot de passe, code MFA).' 'White'
    & aws login --region $Region --profile $Root
    if ($LASTEXITCODE -ne 0) { Arreter 'Connexion annulee ou echouee. Rien n''a ete fait.' }
    $r = Aws-Root @('sts', 'get-caller-identity')
    if ($r.Code -ne 0) { Arreter ('Connexion illisible : ' + (ErreurCourte $r.Erreur)) }
    $id = $r.Texte | ConvertFrom-Json
    if ([string]$id.Account -ne $CompteAttendu) { Deconnecter; Arreter ('Mauvais compte AWS : ' + $id.Account + ' au lieu du compte LTH ' + $CompteAttendu + '. Rien n''a ete fait.') }
    Ecrire ('[ok] Compte LTH ' + $id.Account) 'Green'

    Etape '2/3  Verification de lth-deployer (cree pour Cave Roller)'
    $r = Aws-Root @('iam', 'list-mfa-devices', '--user-name', 'lth-deployer', '--query', 'MFADevices[0].SerialNumber') 'text'
    if ($r.Code -ne 0) { Deconnecter; Arreter 'L''utilisateur lth-deployer n''existe pas. Lance d''abord l''INSTALLER_COMPTE de Cave Roller, puis relance cet outil.' }
    $serie = $r.Texte.Trim()
    if (-not $serie -or $serie -eq 'None') { Deconnecter; Arreter 'lth-deployer n''a pas de code du telephone. Relance l''INSTALLER_COMPTE de Cave Roller, puis cet outil.' }
    Ecrire ('[ok] lth-deployer et son code du telephone (' + $serie.Split('/')[-1] + ')') 'Green'

    Etape '3/3  Role et plafond de droits de Moon Crown'
    $r = Aws-Root @('cloudformation', 'deploy', '--template-file', (Join-Path $PSScriptRoot 'acces.yaml'), '--stack-name', $PileAcces,
        '--capabilities', 'CAPABILITY_NAMED_IAM', '--no-fail-on-empty-changeset', '--tags', 'projet=mooncrown') 'text'
    if ($r.Code -ne 0) {
        $d = Aws-Root @('cloudformation', 'describe-stack-events', '--stack-name', $PileAcces, '--max-items', '30', '--query', "StackEvents[?contains(ResourceStatus, 'FAILED')].[LogicalResourceId, ResourceStatusReason]") 'text'
        Ecrire $d.Texte 'DarkYellow'
        Deconnecter
        Arreter ('Creation de l''acces refusee (' + (ErreurCourte $r.Erreur) + '). Copie tout ce qui est affiche pour Claude.')
    }
    Ecrire '[ok] lth-deploiement-mooncrown et mooncrown-limite-fonctions sont en place' 'Green'
    Noter 'acces Moon Crown installe'

    Deconnecter
    Ecrire ''
    Ecrire '[ok] Compte root deconnecte de ce PC.' 'Green'
    Ecrire ''
    Ecrire 'ACCES INSTALLE. Lance maintenant TOUT_DEPLOYER.bat (racine du dossier).' 'Green'
    Ecrire 'Pense a te deconnecter aussi du site AWS dans le navigateur.' 'White'
    Noter 'TERMINE'
} finally {
    Effacer
}
exit 0
