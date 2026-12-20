# =============================================================================
#  TOUT_DEPLOYER_LTH.ps1 - LTH Studio - mise en ligne de TOUS les jeux en un double-clic
#  (20/12/2026, demande de Thomas : un seul bouton pour Cave Roller et Moon Crown).
#  Lance par LTH STUDIO\TOUT_DEPLOYER_LTH.bat.
#
#   1. UN code du telephone pour tous les jeux (session de 1 heure, en memoire seulement,
#      passee aux outils de chaque jeu par l'environnement du processus, jamais sur le disque).
#   2. UN apercu : l'outil de chaque jeu montre ce qui partirait, sans rien envoyer.
#   3. UN "O".
#   4. Envoi jeu par jeu, avec SON outil et SON acces AWS (chaque jeu garde son role a part).
#  Pour ajouter un jeu : une ligne dans $Jeux. Messages sans accents (PowerShell 5.1).
# =============================================================================
$Racine = Split-Path -Parent $PSScriptRoot
$Jeux = @(
    @{ Nom = 'Cave Roller'; Outil = 'Cave Roller\Outils\TOUT_DEPLOYER.ps1' },
    @{ Nom = 'Moon Crown';  Outil = 'Dark Moon\AWS\Outils\TOUT_DEPLOYER.ps1' }
)
$Profil        = 'lth-deploy'
$Region        = 'eu-west-3'
$CompteAttendu = '906515679954'
$UserAttendu   = ':user/lth-deployer'
$ProgressPreference = 'SilentlyContinue'

function Ecrire([string]$t, [string]$c = 'Gray') { Write-Host $t -ForegroundColor $c }
function Titre([string]$t) {
    Ecrire ''
    Ecrire '############################################################' 'Magenta'
    Ecrire ('  ' + $t) 'Magenta'
    Ecrire '############################################################' 'Magenta'
}
function Nettoyer {
    Remove-Item -Path Env:LTH_SESSION_JSON, Env:LTH_MODE -ErrorAction SilentlyContinue
}
function Arreter([string]$t) {
    Ecrire ''
    Ecrire ('ARRET : ' + $t) 'Red'
    Nettoyer
    exit 1
}
function AppelAws([string[]]$Arguments) {
    $ancien = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $sauve = @($env:AWS_ACCESS_KEY_ID, $env:AWS_SECRET_ACCESS_KEY, $env:AWS_SESSION_TOKEN, $env:AWS_PROFILE)
    Remove-Item -Path Env:AWS_ACCESS_KEY_ID, Env:AWS_SECRET_ACCESS_KEY, Env:AWS_SESSION_TOKEN, Env:AWS_PROFILE -ErrorAction SilentlyContinue
    try {
        $out = & aws @Arguments --profile $Profil --region $Region --output json 2>&1
        $code = $LASTEXITCODE
    } finally {
        if ($sauve[0]) { $env:AWS_ACCESS_KEY_ID = $sauve[0] }
        if ($sauve[1]) { $env:AWS_SECRET_ACCESS_KEY = $sauve[1] }
        if ($sauve[2]) { $env:AWS_SESSION_TOKEN = $sauve[2] }
        if ($sauve[3]) { $env:AWS_PROFILE = $sauve[3] }
        $ErrorActionPreference = $ancien
    }
    [pscustomobject]@{ Code = $code; Texte = (($out | ForEach-Object { "$_" }) -join "`n") }
}
function LancerJeu($jeu, [string]$mode) {
    $env:LTH_MODE = $mode
    # Meme fenetre (couleurs et questions du jeu gardees), on attend la fin, on lit le code de sortie.
    $arg = '-NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $Racine $jeu.Outil) + '"'
    $p = Start-Process -FilePath 'powershell' -ArgumentList $arg -NoNewWindow -Wait -PassThru
    return [int]$p.ExitCode
}

Ecrire '============================================================' 'Cyan'
Ecrire '  LTH Studio - mise en ligne de TOUS les jeux' 'Cyan'
Ecrire ('  (' + (($Jeux | ForEach-Object { $_.Nom }) -join ', ') + ' : un seul code, un seul "O")') 'Cyan'
Ecrire '============================================================' 'Cyan'
foreach ($j in $Jeux) { if (-not (Test-Path -LiteralPath (Join-Path $Racine $j.Outil))) { Arreter ('Outil introuvable pour ' + $j.Nom + ' : ' + (Join-Path $Racine $j.Outil)) } }
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) { Arreter 'AWS CLI introuvable sur ce PC.' }

# --- 1. Un seul code du telephone -------------------------------------------------------------
Titre '1/3  Code du telephone (une seule fois pour tous les jeux)'
$r = AppelAws @('sts', 'get-caller-identity')
if ($r.Code -ne 0) { Arreter ('Connexion AWS impossible avec le profil "' + $Profil + '" (installe par l''INSTALLER_COMPTE de Cave Roller). Detail : ' + $r.Texte) }
$id = $r.Texte | ConvertFrom-Json
if ([string]$id.Account -ne $CompteAttendu) { Arreter ('Mauvais compte AWS : ' + $id.Account + '. Rien n''a ete fait.') }
if (-not ([string]$id.Arn).EndsWith($UserAttendu)) { Arreter ('Le profil "' + $Profil + '" n''est pas lth-deployer : ' + $id.Arn) }
$r = AppelAws @('iam', 'list-mfa-devices', '--user-name', 'lth-deployer')
$serie = ''
if ($r.Code -eq 0) { $a = @(($r.Texte | ConvertFrom-Json).MFADevices); if ($a.Count -ge 1 -and $a[0]) { $serie = [string]$a[0].SerialNumber } }
if (-not $serie) { Arreter 'Aucun appareil de double verification pour lth-deployer. Rien n''a ete envoye.' }
Ecrire ('[..] Ouvre l''application d''authentification du telephone, ligne ' + $serie.Split('/')[-1] + '.') 'White'
Ecrire '     (Si le code est refuse : heure du telephone en reglage automatique.)' 'DarkGray'
$session = $null
for ($essai = 1; $essai -le 3; $essai++) {
    $code = ([string](Read-Host 'Code a 6 chiffres')) -replace '\s', ''
    if ($code -notmatch '^[0-9]{6}$') { Ecrire 'Il faut les 6 chiffres affiches par l''application.' 'DarkYellow'; continue }
    $r = AppelAws @('sts', 'get-session-token', '--serial-number', $serie, '--token-code', $code, '--duration-seconds', '3600')
    if ($r.Code -eq 0) { $session = ($r.Texte | ConvertFrom-Json).Credentials; break }
    Ecrire '[!] Code refuse. Attends que le code CHANGE sur le telephone, puis tape le nouveau.' 'DarkYellow'
}
if (-not $session) { Arreter 'Code refuse 3 fois. Rien n''a ete envoye.' }
$env:LTH_SESSION_JSON = ($session | ConvertTo-Json -Compress)
$session = $null
Ecrire '[ok] Code accepte (1 heure, gardee en memoire seulement)' 'Green'

try {
    # --- 2. Apercu de chaque jeu ------------------------------------------------------------------
    Titre '2/3  Ce qui va partir, jeu par jeu (rien n''est envoye ici)'
    $aEnvoyer = @()
    foreach ($j in $Jeux) {
        Titre ('Apercu : ' + $j.Nom)
        $c = LancerJeu $j 'apercu'
        if ($c -eq 10) { $aEnvoyer += $j }
        elseif ($c -ne 0) { Arreter ($j.Nom + ' : l''apercu s''est arrete (message rouge ci-dessus). Rien n''a ete envoye, pour aucun jeu.') }
    }
    Ecrire ''
    if ($aEnvoyer.Count -eq 0) { Ecrire 'Rien a mettre en ligne : tous les jeux sont deja a jour.' 'Green'; Nettoyer; exit 0 }
    Ecrire ('A mettre en ligne : ' + (($aEnvoyer | ForEach-Object { $_.Nom }) -join ', ')) 'Yellow'
    $rep = Read-Host 'Tout mettre en ligne maintenant ? Tape O puis Entree (toute autre reponse annule)'
    if ($rep.Trim().ToUpper() -ne 'O') { Ecrire 'Annule : rien n''a ete envoye.' 'Yellow'; Nettoyer; exit 0 }

    # --- 3. Envoi, jeu par jeu ------------------------------------------------------------------
    Titre '3/3  Mise en ligne'
    $faits = @()
    foreach ($j in $aEnvoyer) {
        Titre ('Mise en ligne : ' + $j.Nom)
        $c = LancerJeu $j 'envoi'
        if ($c -ne 0) {
            $reste = @($aEnvoyer | Where-Object { $faits -notcontains $_.Nom -and $_.Nom -ne $j.Nom } | ForEach-Object { $_.Nom })
            Arreter ($j.Nom + ' : la mise en ligne s''est arretee (message rouge ci-dessus).' + $(if ($faits.Count) { ' Deja en ligne : ' + ($faits -join ', ') + '.' } else { '' }) + $(if ($reste.Count) { ' Pas envoye : ' + ($reste -join ', ') + '.' } else { '' }))
        }
        $faits += $j.Nom
    }
    Ecrire ''
    Ecrire ('TERMINE : ' + ($faits -join ', ') + ' en ligne.') 'Green'
} finally {
    Nettoyer
}
exit 0
