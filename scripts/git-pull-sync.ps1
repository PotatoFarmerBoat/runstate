# RunState repo auto-sync: pulls latest from GitHub into OneDrive clone.
# Scheduled via Windows Task Scheduler — runs every 15 minutes.
# See Technical/SOFTWARE.md "Three-Way Sync" for context.

$repoPath = "c:\Users\User\OneDrive - Simandl\UniFi Config Guard"
$logFile  = "$repoPath\scripts\git-pull-sync.log"

Set-Location $repoPath

# Only pull if working tree is clean — never overwrite uncommitted local changes silently
$status = git status --porcelain 2>&1
if ($status) {
    $msg = "$(Get-Date -Format 'yyyy-MM-dd HH:mm') SKIPPED — uncommitted local changes detected. Run 'git status' to inspect."
    Add-Content $logFile $msg
    exit 0
}

$result = git pull origin main 2>&1
$msg = "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $result"
Add-Content $logFile $msg
