# =============================================================================
#  TABLEAU_DE_BORD.ps1 - LTH Studio - le tableau de bord commun depuis le bureau, sans ouvrir AWS
#  (Thomas, 2027-01-01). Lance par TABLEAU_DE_BORD.bat (LTH STUDIO\Outils LTH).
#
#   1. Le code a 6 chiffres du telephone (ligne lth-deployer). Jetons EN MEMOIRE seulement, 1 heure.
#   2. Le role "lth-deploiement-pilotage" : il ne sait QUE lire le mot de passe du tableau commun et son adresse.
#   3. Au choix : copier le mot de passe (jamais affiche, efface du presse-papiers apres 60 s),
#      telecharger les chiffres des jeux dans "LTH STUDIO\Donnees tableau de bord\<date>", ouvrir le tableau.
#  Rien n'est ecrit sur le disque a part les fichiers de chiffres. Messages sans accents : PowerShell 5.1.
# =============================================================================
$ErrorActionPreference = 'Stop'
$Profil = 'lth-deploy'
$Region = 'eu-west-3'
$Jeux = @('mooncrown', 'caveroller')
$Racine = Split-Path -Parent $PSScriptRoot          # LTH STUDIO
$Sortie = Join-Path $Racine 'Donnees tableau de bord'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
$Jetons = $null

function Ecrire([string]$t, [string]$c = 'Gray') { Write-Host $t -ForegroundColor $c }
function Arreter([string]$t) { Ecrire ''; Ecrire ('ARRET : ' + $t) 'Red'; Ecrire ''; Read-Host 'Entree pour fermer' | Out-Null; exit 1 }

# Appel de l'AWS CLI : sans jetons = profil lth-deploy (presque aucun droit) ; avec = les jetons en memoire.
function AppelAws([string[]]$a, $j = $null) {
    $sauve = @($env:AWS_ACCESS_KEY_ID, $env:AWS_SECRET_ACCESS_KEY, $env:AWS_SESSION_TOKEN, $env:AWS_PROFILE)
    $ancien = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try {
        if ($j) {
            $env:AWS_PROFILE = $null
            $env:AWS_ACCESS_KEY_ID = $j.AccessKeyId; $env:AWS_SECRET_ACCESS_KEY = $j.SecretAccessKey; $env:AWS_SESSION_TOKEN = $j.SessionToken
            $out = & aws @a --region $Region --output json 2>&1
        } else {
            $env:AWS_ACCESS_KEY_ID = $null; $env:AWS_SECRET_ACCESS_KEY = $null; $env:AWS_SESSION_TOKEN = $null
            $out = & aws @a --profile $Profil --region $Region --output json 2>&1
        }
        $code = $LASTEXITCODE
    } finally {
        $env:AWS_ACCESS_KEY_ID = $sauve[0]; $env:AWS_SECRET_ACCESS_KEY = $sauve[1]; $env:AWS_SESSION_TOKEN = $sauve[2]; $env:AWS_PROFILE = $sauve[3]
        $ErrorActionPreference = $ancien
    }
    $texte = (($out | ForEach-Object { "$_" }) -join "`n")
    [pscustomobject]@{ Ok = ($code -eq 0); Texte = $texte }
}
function Court([string]$e) {
    if ($e -match 'invalid MFA|MultiFactorAuthentication') { return 'code expire ou errone' }
    $l = @($e -split "`n" | Where-Object { $_ -match 'error' })
    if ($l.Count) { return ($l[-1] -replace '^\s*aws:\s*\[ERROR\]:\s*', '').Trim() } else { return $e.Trim() }
}

Ecrire '============================================================' 'Cyan'
Ecrire '  LTH Studio - tableau de bord commun (code du telephone)' 'Cyan'
Ecrire '============================================================' 'Cyan'
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) { Arreter 'AWS CLI introuvable sur ce PC.' }

# --- 1. Qui suis-je, et le code du telephone -----------------------------------------------------------
$r = AppelAws @('sts', 'get-caller-identity')
if (-not $r.Ok) { Arreter ('Connexion AWS impossible avec le profil "' + $Profil + '" : ' + (Court $r.Texte)) }
$id = $r.Texte | ConvertFrom-Json
if (-not ([string]$id.Arn).EndsWith(':user/lth-deployer')) { Arreter ('Ce n''est pas l''acces lth-deployer de LTH Studio : ' + $id.Arn) }
$r = AppelAws @('iam', 'list-mfa-devices', '--user-name', 'lth-deployer')
$serie = ''
if ($r.Ok) { $m = @(($r.Texte | ConvertFrom-Json).MFADevices); if ($m.Count -and $m[0]) { $serie = [string]$m[0].SerialNumber } }
if (-not $serie) { Arreter 'Aucun appareil de double verification pour lth-deployer.' }
Ecrire ('[..] Ouvre l''application du telephone, ligne ' + $serie.Split('/')[-1] + '.') 'White'
$arn = 'arn:aws:iam::' + $id.Account + ':role/lth-deploiement-pilotage'
for ($essai = 1; $essai -le 3; $essai++) {
    $code = ([string](Read-Host 'Code a 6 chiffres')) -replace '\s', ''
    if ($code -notmatch '^[0-9]{6}$') { Ecrire 'Il faut les 6 chiffres affiches par l''application.' 'DarkYellow'; continue }
    $r = AppelAws @('sts', 'assume-role', '--role-arn', $arn, '--role-session-name', ('bureau-' + (Get-Date -Format 'yyyyMMddHHmmss')),
        '--duration-seconds', '3600', '--serial-number', $serie, '--token-code', $code)
    if ($r.Ok) { $Jetons = ($r.Texte | ConvertFrom-Json).Credentials; break }
    if ($r.Texte -match 'AccessDenied|not authorized' -and $r.Texte -notmatch 'MultiFactor') {
        Arreter 'L''acces "lth-deploiement-pilotage" n''existe pas encore : relance une fois installer.sh dans CloudShell (voir le message de Claude).'
    }
    Ecrire ('[!] Code refuse (' + (Court $r.Texte) + '). Attends que le code CHANGE sur le telephone, puis tape le nouveau.') 'DarkYellow'
}
if (-not $Jetons) { Arreter 'Code refuse 3 fois. Verifie l''heure du telephone (reglage automatique).' }
Ecrire '[ok] Double verification acceptee (1 heure, rien d''ecrit sur le disque)' 'Green'

# --- 2. Mot de passe et adresse, lus une fois, gardes en memoire ------------------------------------------
$r = AppelAws @('ssm', 'get-parameter', '--name', '/lth/pilotage/mot-de-passe', '--with-decryption', '--query', 'Parameter.Value') $Jetons
if (-not $r.Ok) { Arreter ('Mot de passe illisible : ' + (Court $r.Texte)) }
$Mdp = [string]($r.Texte | ConvertFrom-Json)
$r = AppelAws @('cloudformation', 'describe-stacks', '--stack-name', 'lth-pilotage', '--query', "Stacks[0].Outputs[?OutputKey=='AdresseTableau'].OutputValue | [0]") $Jetons
if (-not $r.Ok) { Arreter ('Adresse du tableau illisible : ' + (Court $r.Texte)) }
$Url = [string]($r.Texte | ConvertFrom-Json)
$Entetes = @{ Authorization = ('Basic ' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('lth:' + $Mdp))) }
Ecrire ('[ok] Tableau de bord commun : ' + $Url + '   (utilisateur lth)') 'Green'

# --- 3. Le menu ----------------------------------------------------------------------------------------------
function Telecharger {
    $dossier = Join-Path $Sortie (Get-Date -Format 'yyyy-MM-dd_HH-mm')
    New-Item -ItemType Directory -Force -Path $dossier | Out-Null
    foreach ($j in $Jeux) {
        foreach ($f in @('data.json', 'tags.json')) {
            $cible = Join-Path $dossier ($j + '_' + $f)
            try {
                Invoke-WebRequest -Uri ($Url + $j + '/' + $f) -Headers $Entetes -UseBasicParsing -TimeoutSec 60 -OutFile $cible
                Ecrire ('[ok] ' + $j + '_' + $f + ' (' + [math]::Round((Get-Item $cible).Length / 1KB) + ' Ko)') 'Green'
            } catch {
                $c = 0; if ($_.Exception.Response) { $c = [int]$_.Exception.Response.StatusCode }
                if ($f -eq 'tags.json' -and ($c -eq 403 -or $c -eq 404)) { Ecrire ('[--] ' + $j + ' : pas encore d''etiquettes') 'DarkGray' }
                else { Ecrire ('[!] ' + $j + '_' + $f + ' : echec (' + $c + ')') 'DarkYellow' }
            }
        }
    }
    Ecrire ('Fichiers dans : ' + $dossier) 'White'
    Ecrire 'Glisse-les dans la conversation avec Claude (ils ne contiennent aucun mot de passe).' 'White'
    try { Start-Process explorer.exe $dossier } catch { }
}
function CopierMotDePasse {
    Set-Clipboard -Value $Mdp
    Ecrire '[ok] Mot de passe copie (Ctrl + V pour le coller). Il sera efface du presse-papiers dans 60 secondes.' 'Green'
    Ecrire '     Ne le colle jamais dans une conversation.' 'DarkGray'
    Start-Job -ScriptBlock { Start-Sleep -Seconds 60; Set-Clipboard -Value ' ' } | Out-Null
}

while ($true) {
    Ecrire ''
    Ecrire '  1  Telecharger les chiffres des jeux (pour Claude)' 'White'
    Ecrire '  2  Copier le mot de passe du tableau de bord' 'White'
    Ecrire '  3  Ouvrir le tableau de bord (et copier le mot de passe)' 'White'
    Ecrire '  4  Quitter' 'White'
    switch (([string](Read-Host 'Ton choix')).Trim()) {
        '1' { Telecharger }
        '2' { CopierMotDePasse }
        '3' { CopierMotDePasse; Start-Process $Url; Ecrire 'Utilisateur : lth   Mot de passe : Ctrl + V' 'White' }
        '4' { $Mdp = $null; $Jetons = $null; $Entetes = $null; exit 0 }
        default { Ecrire 'Tape 1, 2, 3 ou 4.' 'DarkYellow' }
    }
}
