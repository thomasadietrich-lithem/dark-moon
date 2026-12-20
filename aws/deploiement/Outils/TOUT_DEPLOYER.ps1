# =============================================================================
#  TOUT_DEPLOYER.ps1 - Moon Crown (LTH Studio) - TOUTE la mise en ligne des statistiques en un double-clic
#  (20/12/2026, repris de Cave Roller : meme structure et meme rigueur que NeuroVision).
#  Lance par TOUT_DEPLOYER.bat (racine du dossier).
#
#   1. UNE double verification (code du telephone). Jetons EN MEMOIRE seulement, effaces a la fin. 1 heure.
#   2. UN apercu : chaque piece de A_DEPLOYER est comparee a ce qui est DEJA en ligne. Ce qui est identique
#      ne repart pas. Rien a envoyer = on s'arrete la. La toute premiere fois : le mot de passe du tableau de bord.
#   3. UN "O".
#   4. Envoi dans l'ordre : modele AWS -> page du tableau de bord -> recalcul des chiffres. Puis verification
#      EN LIGNE : un faux envoi du jeu (marque "essai", ecarte du tableau de bord), le tableau ferme sans mot de passe.
#  Messages sans accents : PowerShell 5.1 les lirait mal.
# =============================================================================
$NomOutil = 'TOUT'
. (Join-Path $PSScriptRoot 'commun.ps1')

$Modele = Join-Path $AD '1_AWS\cloudformation.yaml'
$DossierPage = Join-Path $AD '2_TableauDeBord'
$Page = @(
    @{ Fichier = 'index.html';      Type = 'text/html; charset=utf-8' },
    @{ Fichier = 'noms.json';       Type = 'application/json; charset=utf-8' },
    @{ Fichier = 'logo_studio.png'; Type = 'image/png' },
    @{ Fichier = 'logo_jeu.png';    Type = 'image/png' }
)
$OrigineJeu = 'https://thomasadietrich-lithem.github.io'

# Code de reponse d'une adresse (sans suivre les erreurs).
function CodeHttp([string]$url, [string]$methode = 'GET', [hashtable]$entetes = @{}, [string]$corps = $null) {
    try {
        $p = @{ Uri = $url; Method = $methode; UseBasicParsing = $true; TimeoutSec = 30; MaximumRedirection = 0; Headers = $entetes }
        if ($corps) { $p.Body = [Text.Encoding]::UTF8.GetBytes($corps); $p.ContentType = 'text/plain' }
        return [int](Invoke-WebRequest @p).StatusCode
    } catch { if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode } else { return 0 } }
}
function Sha256Texte([string]$t) {
    $sha = [Security.Cryptography.SHA256]::Create()
    return (($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($t)) | ForEach-Object { $_.ToString('x2') }) -join '')
}
function EtiquetteEnLigne([string]$bucket, [string]$cle) {
    $r = AppelAws @('s3api', 'head-object', '--bucket', $bucket, '--key', $cle, '--query', 'ETag') 'stats' 'text'
    if ($r.Code -ne 0) { return '' }
    return ($r.Texte.Trim() -replace '"', '').ToLower()
}
function LireMotDePasse {
    Ecrire 'Choisis le mot de passe du tableau de bord : 12 a 64 signes, lettres et chiffres seulement.' 'White'
    Ecrire 'Rien ne s''affiche pendant la frappe. Note-le dans ton gestionnaire de mots de passe.' 'DarkGray'
    for ($i = 0; $i -lt 3; $i++) {
        $s1 = Read-Host 'Mot de passe' -AsSecureString
        $p1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s1))
        $s2 = Read-Host 'Encore une fois' -AsSecureString
        $p2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s2))
        if ($p1 -cne $p2) { Ecrire 'Les deux mots de passe sont differents. On recommence.' 'DarkYellow'; continue }
        if ($p1 -notmatch '^[A-Za-z0-9]{12,64}$') { Ecrire 'Il faut 12 a 64 signes, lettres et chiffres seulement. On recommence.' 'DarkYellow'; continue }
        return $p1
    }
    Arreter 'Mot de passe non choisi. Rien n''a ete envoye.'
}

Ecrire '============================================================' 'Cyan'
Ecrire '  Moon Crown - TOUTE la mise en ligne des statistiques' 'Cyan'
Ecrire '  (reception des evenements, tableau de bord : un seul code, un seul "O")' 'Cyan'
Ecrire '============================================================' 'Cyan'
Noter 'debut'
if (-not (Test-Path $Modele)) { Arreter ('Fichier introuvable : ' + $Modele) }
foreach ($p in $Page) { if (-not (Test-Path (Join-Path $DossierPage $p.Fichier))) { Arreter ('Fichier introuvable : ' + (Join-Path $DossierPage $p.Fichier)) } }

try {
    # --- 1. Une seule double verification -------------------------------------------------------
    Etape '1/3  Double verification (une seule fois pour tout)'
    OuvrirSession

    # --- 2. Un seul apercu : ce qui differe de ce qui est en ligne ------------------------------
    Etape '2/3  Ce qui va partir (compare a ce qui est en ligne)'
    $aEnvoyer = @()
    $reglages = @()
    $premiere = $false
    $r = AppelAws @('cloudformation', 'describe-stacks', '--stack-name', $Pile, '--query', 'Stacks[0].StackStatus') 'stats' 'text'
    # Pile absente = ValidationError de DescribeStacks (PowerShell 5.1 coupe les longues lignes d'erreur : on ne
    # cherche donc pas la phrase entiere "does not exist").
    if ($r.Code -ne 0 -and $r.Erreur -match 'ValidationError') { $premiere = $true }
    elseif ($r.Code -ne 0) { Arreter ('La pile "' + $Pile + '" est illisible (' + (ErreurCourte $r.Erreur) + '). Rien n''a ete envoye.') }
    else {
        $etat = $r.Texte.Trim()
        if ($etat -eq 'ROLLBACK_COMPLETE') { Arreter 'La premiere creation avait echoue (ROLLBACK_COMPLETE). Supprime la pile "mooncrown-stats" dans la console CloudFormation, puis relance. Rien n''a ete envoye.' }
        if ($etat -notmatch '_COMPLETE$' -or $etat -match 'IN_PROGRESS') { Arreter ('La pile AWS n''est pas dans un etat stable (' + $etat + '). Rien n''a ete envoye.') }
    }

    # Appels simultanes reserves : 2 si le compte le permet (plafond de la facture), sinon pas de reserve.
    $reserve = 0
    $r = AppelAws @('lambda', 'get-account-settings', '--query', 'AccountLimit.ConcurrentExecutions') 'stats' 'text'
    if ($r.Code -eq 0 -and ($r.Texte.Trim() -as [int]) -ge 100) { $reserve = 2 }

    $empLocale = Empreinte $Modele
    if ($premiere) {
        Ecrire '[+] PREMIERE MISE EN LIGNE : tout sera cree (10 a 15 minutes, CloudFront est long a la premiere fois).' 'Yellow'
        $aEnvoyer += 'modele'
        if ($env:LTH_MODE -ne 'apercu') {   # avec le lanceur LTH : demande seulement au moment de l'envoi
            $mdp = LireMotDePasse
            $reglages += ('DashboardPassword=' + $mdp)
            $mdp = $null
            $courriel = ([string](Read-Host 'Courriel des alertes (coupe-circuit, budget) - Entree = aucun')).Trim()
            if ($courriel) {
                if ($courriel -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') { Arreter 'Cette adresse n''a pas la forme d''une adresse de courriel. Rien n''a ete envoye.' }
                $reglages += ('AlertEmail=' + $courriel)
            }
        }
        $pageAEnvoyer = $Page
        $aEnvoyer += 'page'
    } else {
        $empEnLigne = SortiePile 'Empreinte'
        if ($empLocale -eq $empEnLigne) { Ecrire '[=] Modele AWS : deja en ligne, identique' 'DarkGray' }
        else { Ecrire ('[+] Modele AWS : A ENVOYER (en ligne : ' + $(if ($empEnLigne) { $empEnLigne.Substring(0, 8) } else { 'ancienne version' }) + ', ici : ' + $empLocale.Substring(0, 8) + ')') 'Yellow'; $aEnvoyer += 'modele' }
        $bucket = SortiePile 'DashboardBucketName'
        if (-not $bucket) { Arreter 'Bucket du tableau de bord introuvable dans la pile. Rien n''a ete envoye.' }
        $pageAEnvoyer = @()
        foreach ($p in $Page) {
            $local = Empreinte (Join-Path $DossierPage $p.Fichier) 'MD5'
            if ($local -eq (EtiquetteEnLigne $bucket $p.Fichier)) { Ecrire ('[=] Page ' + $p.Fichier + ' : deja en ligne, identique') 'DarkGray' }
            else { Ecrire ('[+] Page ' + $p.Fichier + ' : A ENVOYER') 'Yellow'; $pageAEnvoyer += $p }
        }
        if ($pageAEnvoyer.Count -gt 0) { $aEnvoyer += 'page' }
        # Coupe-circuit : si la reception a ete fermee (trop d'appels), on le dit et on rouvre.
        $r = AppelAws @('lambda', 'get-function-concurrency', '--function-name', 'mooncrown-stats', '--query', 'ReservedConcurrentExecutions') 'stats' 'text'
        if ($r.Code -eq 0 -and $r.Texte.Trim() -eq '0') {
            Ecrire '[!] La reception des statistiques est FERMEE par le coupe-circuit (trop d''appels). Elle sera rouverte.' 'Yellow'
            $aEnvoyer += 'reouverture'
        }
    }

    Ecrire ''
    if ($aEnvoyer.Count -eq 0) {
        Ecrire 'Rien a mettre en ligne : tout est deja a jour.' 'Green'
        Noter 'rien a mettre en ligne'
        Effacer
        exit 0
    }
    if (-not (Confirmer)) {
        Ecrire 'Annule : rien n''a ete envoye.' 'Yellow'
        Noter 'annule apres l''apercu'
        Effacer
        exit 0
    }

    # --- 3. Envoi, dans l'ordre, puis verification en ligne ------------------------------------
    Etape '3/3  Mise en ligne'
    Noter ('envoi : ' + ($aEnvoyer -join ', '))
    if ($aEnvoyer -contains 'modele') {
        Ecrire '[..] Modele AWS : envoi en cours (plusieurs minutes, ne ferme pas la fenetre)...' 'White'
        $arguments = @('cloudformation', 'deploy', '--template-file', $Modele, '--stack-name', $Pile, '--capabilities', 'CAPABILITY_IAM',
            '--tags', 'projet=mooncrown', '--no-fail-on-empty-changeset', '--parameter-overrides', ('Empreinte=' + $empLocale), ('MaxConcurrency=' + $reserve)) + $reglages
        $r = AppelAws $arguments 'stats' 'text'
        $arguments = $null; $reglages = $null
        if ($r.Code -ne 0) {
            $d = AppelAws @('cloudformation', 'describe-stack-events', '--stack-name', $Pile, '--max-items', '40', '--query', "StackEvents[?contains(ResourceStatus, 'FAILED')].[LogicalResourceId, ResourceStatusReason]") 'stats' 'text'
            Ecrire $d.Texte 'DarkYellow'
            Noter ('echec du modele : ' + ($d.Texte -replace "`r?`n", ' | '))
            Arreter ('Le modele AWS a ete refuse (' + (ErreurCourte $r.Erreur) + '). AWS est revenu a la version precedente ; la page n''a PAS ete envoyee. Copie tout ce qui est affiche pour Claude.')
        }
        if ((SortiePile 'Empreinte') -ne $empLocale) { Arreter 'Verification : l''empreinte en ligne ne correspond pas au modele envoye. La page n''a PAS ete envoyee.' }
        Ecrire '[ok] Modele AWS en ligne et verifie (empreinte identique)' 'Green'
        Noter ('modele en ligne : ' + $empLocale.Substring(0, 8))
    }
    $bucket = SortiePile 'DashboardBucketName'
    if ($aEnvoyer -contains 'page') {
        foreach ($p in $pageAEnvoyer) {
            $f = Join-Path $DossierPage $p.Fichier
            $r = AppelAws @('s3', 'cp', $f, ('s3://' + $bucket + '/' + $p.Fichier), '--content-type', $p.Type, '--cache-control', 'no-store', '--only-show-errors') 'stats' 'text'
            if ($r.Code -ne 0) { Arreter ('Envoi de ' + $p.Fichier + ' refuse (' + (ErreurCourte $r.Erreur) + ').') }
            if ((EtiquetteEnLigne $bucket $p.Fichier) -ne (Empreinte $f 'MD5')) { Arreter ('Verification : ' + $p.Fichier + ' en ligne ne correspond pas au fichier envoye.') }
            Ecrire ('[ok] Page ' + $p.Fichier + ' en ligne et verifiee') 'Green'
            Noter ('page en ligne : ' + $p.Fichier)
        }
    }
    if ($aEnvoyer -contains 'reouverture') {
        if ($reserve -gt 0) { $r = AppelAws @('lambda', 'put-function-concurrency', '--function-name', 'mooncrown-stats', '--reserved-concurrent-executions', [string]$reserve) 'stats' 'text' }
        else { $r = AppelAws @('lambda', 'delete-function-concurrency', '--function-name', 'mooncrown-stats') 'stats' 'text' }
        if ($r.Code -ne 0) { Arreter ('Reouverture de la reception refusee (' + (ErreurCourte $r.Erreur) + ').') }
        Ecrire '[ok] Reception des statistiques rouverte' 'Green'
        Noter 'reception rouverte'
    }

    # Verification finale, vue de l'exterieur : un faux envoi du jeu (marque essai), puis le tableau de bord.
    $urlEvt = SortiePile 'AdresseEvenements'
    $urlPage = SortiePile 'DashboardUrl'
    $ok = $true
    if ($urlEvt) {
        $c = CodeHttp $urlEvt
        if ($c -eq 405) { Ecrire '[ok] Reception : refuse bien ce qui n''est pas un envoi du jeu' 'Green' } else { Ecrire ('[attention] Reception : reponse inattendue a une simple visite (' + $c + ', attendu 405).') 'DarkYellow'; $ok = $false }
        $corps = '{"device":"verification-deploiement","version":"outil","platform":"outil","build":"demo","lang":"fr","events":[{"e":"verification","run":"deploiement","t":' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() + ',"test":true}]}'
        $c = 0
        for ($i = 0; $i -lt 6 -and $c -ne 204; $i++) {
            if ($i -gt 0) { Start-Sleep -Seconds 20 }
            $c = CodeHttp $urlEvt 'POST' @{ Origin = $OrigineJeu; 'x-amz-content-sha256' = (Sha256Texte $corps) } $corps
        }
        if ($c -eq 204) { Ecrire '[ok] Reception : un envoi d''essai du jeu est bien arrive' 'Green' } else { Ecrire ('[ATTENTION] Reception : l''envoi d''essai a recu ' + $c + ' (attendu 204). A signaler a Claude.') 'Red'; $ok = $false }
        $c = CodeHttp $urlEvt 'POST' @{ Origin = 'https://exemple.invalid'; 'x-amz-content-sha256' = (Sha256Texte $corps) } $corps
        if ($c -eq 403) { Ecrire '[ok] Reception : refuse un envoi venu d''un autre site' 'Green' } else { Ecrire ('[ATTENTION] Reception : un autre site a recu ' + $c + ' (attendu 403). A signaler a Claude.') 'Red'; $ok = $false }
        Noter ('verification de la reception : ' + $(if ($ok) { 'ok' } else { 'a revoir' }))
    }
    $r = AppelAws @('lambda', 'invoke', '--function-name', 'mooncrown-stats-bilan', (Join-Path $Tmp 'bilan.json'), '--query', 'StatusCode') 'stats' 'text'
    if ($r.Code -eq 0 -and (Test-Path (Join-Path $Tmp 'bilan.json'))) { Ecrire ('[ok] Chiffres recalcules : ' + (Get-Content -Raw (Join-Path $Tmp 'bilan.json'))) 'Green' }
    else { Ecrire ('[attention] Le recalcul des chiffres n''a pas marche (' + (ErreurCourte $r.Erreur) + '). Il repassera dans 10 minutes.') 'DarkYellow'; Noter 'recalcul en echec' }
    if ($urlPage) {
        $c = CodeHttp $urlPage
        if ($c -eq 401) { Ecrire '[ok] Tableau de bord : en ligne et ferme sans mot de passe' 'Green' }
        else { Ecrire ('[ATTENTION] Tableau de bord : reponse ' + $c + ' sans mot de passe (attendu : 401). A signaler a Claude.') 'Red'; Noter ('tableau de bord : reponse ' + $c + ' sans mot de passe'); $ok = $false }
    }
    Ecrire ''
    Ecrire ('Tableau de bord : ' + $urlPage + '   (utilisateur lth, ton mot de passe)') 'White'
    Ecrire ('ADRESSE A DONNER A CLAUDE (pour brancher le jeu) : ' + $urlEvt) 'Cyan'
    Ecrire ''
    if ($ok) { Ecrire 'TOUT EST EN LIGNE ET VERIFIE.' 'Green'; Noter 'TERMINE' }
    else { Ecrire 'EN LIGNE, MAIS UNE VERIFICATION A ECHOUE : copie tout ce qui est affiche pour Claude.' 'Yellow'; Noter 'TERMINE avec une verification en echec' }
} finally {
    Effacer
}
exit 0
