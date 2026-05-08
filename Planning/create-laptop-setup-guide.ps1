# Creates "Laptop Dev Setup Guide" as a Word .docx
# Run as: powershell -ExecutionPolicy Bypass -File create-laptop-setup-guide.ps1

$outputPath = "$PSScriptRoot\Laptop-Dev-Setup-Guide.docx"

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$doc = $word.Documents.Add()
$sel = $word.Selection

function Add-Heading1($text) {
    $sel.Style = "Heading 1"
    $sel.TypeText($text)
    $sel.TypeParagraph()
}
function Add-Heading2($text) {
    $sel.Style = "Heading 2"
    $sel.TypeText($text)
    $sel.TypeParagraph()
}
function Add-Body($text) {
    $sel.Style = "Normal"
    $sel.TypeText($text)
    $sel.TypeParagraph()
}
function Add-Bullet($text) {
    $sel.Style = "List Bullet"
    $sel.TypeText($text)
    $sel.TypeParagraph()
}
function Add-Code($text) {
    $sel.Style = "Normal"
    $sel.Font.Name = "Consolas"
    $sel.Font.Size = 9
    $sel.Shading.BackgroundPatternColor = 0xF0F0F0
    $sel.TypeText($text)
    $sel.TypeParagraph()
    $sel.Font.Name = "Calibri"
    $sel.Font.Size = 11
    $sel.Shading.BackgroundPatternColor = -16777216
}
function Add-Note($text) {
    $sel.Style = "Normal"
    $sel.Font.Italic = $true
    $sel.Font.Color = 0x595959
    $sel.TypeText($text)
    $sel.TypeParagraph()
    $sel.Font.Italic = $false
    $sel.Font.Color = -16777216
}
function Add-Gap() {
    $sel.Style = "Normal"
    $sel.TypeParagraph()
}

# TITLE
$sel.Style = "Title"
$sel.TypeText("Getting Your Laptop Ready to Develop RunState.one")
$sel.TypeParagraph()

$sel.Style = "Subtitle"
$sel.TypeText("Windows laptop setup guide -- VSCode + Claude Code + VM 108")
$sel.TypeParagraph()
Add-Gap

# OVERVIEW
Add-Heading1 "Overview"
Add-Body "This guide gets your Windows laptop into an identical working state to the Gaming PC for RunState.one development. The code itself lives on VM 108 (192.168.10.108) -- your laptop is just the terminal. You will SSH in from VSCode and run Claude Code there, exactly as you do from the Gaming PC."
Add-Gap
Add-Body "The three things that were missing when you tried this before:"
Add-Bullet "The homelab CLAUDE.md file (C:\Users\User\CLAUDE.md) -- not on OneDrive, so it was not on your laptop."
Add-Bullet "The Claude Code memory folder (C:\Users\User\.claude\) -- also local to the Gaming PC."
Add-Bullet "SSH access to the homelab VMs."
Add-Gap
Add-Body "This guide fixes all three."
Add-Gap

# WHAT YOU NEED
Add-Heading1 "What You Need Before Starting"
Add-Bullet "Your laptop on the home network (or WireGuard VPN connected if remote)"
Add-Bullet "1Password access -- you may need SSH keys or secrets from here"
Add-Bullet "OneDrive signed in and synced on the laptop"
Add-Bullet "VSCode installed"
Add-Bullet "Claude Code extension installed in VSCode"
Add-Bullet "PowerShell running as Administrator for the symlink steps"
Add-Gap

# STEP 1
Add-Heading1 "Step 1 -- Verify OneDrive Is Syncing the Project"
Add-Body "The RunState project lives at:"
Add-Code "C:\Users\User\OneDrive - Simandl\UniFi Config Guard\"
Add-Body "Open File Explorer and confirm that folder exists and is synced (green tick icon). If it is still downloading, wait for it to finish before continuing."
Add-Gap
Add-Note "Note: The project CLAUDE.md inside that folder is already available on your laptop -- no action needed for it."
Add-Gap

# STEP 2
Add-Heading1 "Step 2 -- Move Homelab CLAUDE.md to OneDrive"
Add-Body "The homelab context file lives at C:\Users\User\CLAUDE.md on the Gaming PC. It is not on OneDrive. The fix is to move it into OneDrive and create a symlink at the original location so Claude Code still finds it in the expected place."
Add-Gap
Add-Heading2 "2a. On the Gaming PC -- run PowerShell as Administrator"
Add-Code "Move-Item `"C:\Users\User\CLAUDE.md`" `"C:\Users\User\OneDrive - Simandl\CLAUDE.md`""
Add-Code "New-Item -ItemType SymbolicLink -Path `"C:\Users\User\CLAUDE.md`" -Target `"C:\Users\User\OneDrive - Simandl\CLAUDE.md`""
Add-Gap
Add-Body "Verify it worked:"
Add-Code "Get-Item `"C:\Users\User\CLAUDE.md`" | Select-Object LinkType, Target"
Add-Body "You should see LinkType = SymbolicLink and the Target pointing into OneDrive."
Add-Gap
Add-Heading2 "2b. On the Laptop -- after OneDrive syncs, run PowerShell as Administrator"
Add-Body "Confirm the file has synced:"
Add-Code "Test-Path `"C:\Users\User\OneDrive - Simandl\CLAUDE.md`""
Add-Body "Then create the same symlink on the laptop:"
Add-Code "New-Item -ItemType SymbolicLink -Path `"C:\Users\User\CLAUDE.md`" -Target `"C:\Users\User\OneDrive - Simandl\CLAUDE.md`""
Add-Gap
Add-Note "Note: If your laptop Windows username is different from 'User', adjust the paths accordingly throughout this guide."
Add-Gap

# STEP 3
Add-Heading1 "Step 3 -- Move the Claude Code Memory Folder to OneDrive"
Add-Body "Claude Code stores its memory, settings, and project history in C:\Users\User\.claude\. Moving this to OneDrive means both machines share the same memory -- Claude will remember context from previous sessions regardless of which machine you are on."
Add-Gap
Add-Heading2 "3a. On the Gaming PC -- run PowerShell as Administrator"
Add-Code "Move-Item `"C:\Users\User\.claude`" `"C:\Users\User\OneDrive - Simandl\.claude`""
Add-Code "New-Item -ItemType SymbolicLink -Path `"C:\Users\User\.claude`" -Target `"C:\Users\User\OneDrive - Simandl\.claude`""
Add-Gap
Add-Heading2 "3b. On the Laptop -- after OneDrive syncs, run PowerShell as Administrator"
Add-Body "If a .claude folder already exists on the laptop from installing Claude Code, rename it first:"
Add-Code "Rename-Item `"C:\Users\User\.claude`" `"C:\Users\User\.claude-laptop-backup`""
Add-Body "Then create the symlink:"
Add-Code "New-Item -ItemType SymbolicLink -Path `"C:\Users\User\.claude`" -Target `"C:\Users\User\OneDrive - Simandl\.claude`""
Add-Gap
Add-Note "Note: After confirming everything works, you can delete the .claude-laptop-backup folder."
Add-Gap

# STEP 4
Add-Heading1 "Step 4 -- Set Up SSH Access to VM 108"
Add-Body "All development happens on VM 108 (192.168.10.108). You need an SSH key on your laptop that VM 108 trusts."
Add-Gap
Add-Heading2 "Option A -- Copy your existing key from the Gaming PC (easiest)"
Add-Body "On the Gaming PC, check if an SSH key exists:"
Add-Code "Test-Path `"C:\Users\User\.ssh\id_ed25519`""
Add-Body "If it exists, copy both id_ed25519 and id_ed25519.pub to C:\Users\User\.ssh\ on your laptop. You can paste the contents via a 1Password secure note to keep it off USB. Keep the private key safe -- treat it like a password."
Add-Gap
Add-Heading2 "Option B -- Generate a new key on the laptop"
Add-Code "ssh-keygen -t ed25519 -C laptop-runstate"
Add-Body "Then add it to VM 108 (you will be prompted for the zac password once):"
Add-Code "ssh-copy-id zac@192.168.10.108"
Add-Gap
Add-Heading2 "Test the connection"
Add-Code "ssh zac@192.168.10.108 echo SSH OK"
Add-Body "You should see 'SSH OK' with no password prompt."
Add-Gap

# STEP 5
Add-Heading1 "Step 5 -- WireGuard VPN (Remote Access Only)"
Add-Note "Skip this step if you are only ever developing while connected to the home network."
Add-Gap
Add-Body "To SSH into VM 108 from outside the home network, the laptop needs its own WireGuard peer on the UDM. Your phone already has a peer -- the laptop needs a separate one."
Add-Gap
Add-Heading2 "On your laptop"
Add-Bullet "Install WireGuard for Windows from wireguard.com"
Add-Bullet "In the WireGuard app, click Add Tunnel > Create from scratch"
Add-Bullet "Note down the laptop public key that is generated"
Add-Gap
Add-Heading2 "On the UDM (open 192.168.0.1 in a browser)"
Add-Bullet "Go to Settings > VPN > WireGuard"
Add-Bullet "Add a new peer with the laptop public key"
Add-Bullet "Assign it a unique IP in 192.168.2.0/24 -- e.g. 192.168.2.3 (phone is 192.168.2.2)"
Add-Bullet "Copy the generated peer config back into the WireGuard app on the laptop"
Add-Gap
Add-Body "Once connected via WireGuard, all homelab VMs are reachable as if you were on the home network."
Add-Gap

# STEP 6
Add-Heading1 "Step 6 -- Open the Project in VSCode"
Add-Body "The project folder is already on OneDrive. Open it in VSCode:"
Add-Bullet "File > Open Folder"
Add-Bullet "Navigate to: C:\Users\User\OneDrive - Simandl\UniFi Config Guard"
Add-Bullet "VSCode will load the workspace with the RunState CLAUDE.md in scope"
Add-Gap
Add-Body "To work directly inside VM 108 from VSCode (recommended):"
Add-Bullet "Install the Remote - SSH extension (ms-vscode-remote.remote-ssh)"
Add-Bullet "Press Ctrl+Shift+P and run: Remote-SSH: Connect to Host"
Add-Bullet "Enter: zac@192.168.10.108"
Add-Bullet "Open the folder: /home/zac/unifi-config-guard/"
Add-Gap

# STEP 7
Add-Heading1 "Step 7 -- Start the Dev Server and Tunnel It to Your Browser"
Add-Body "The Next.js dev server runs on VM 108, not your laptop. You forward port 3000 over SSH so your browser can reach it."
Add-Gap
Add-Heading2 "Open an SSH tunnel"
Add-Code "ssh -L 3000:localhost:3000 zac@192.168.10.108"
Add-Body "Leave this terminal open. In a second terminal connected to VM 108, start the dev server:"
Add-Code "cd ~/unifi-config-guard"
Add-Code "npm run dev"
Add-Gap
Add-Body "Open http://localhost:3000 in your laptop browser. The sign-in page should appear."
Add-Gap
Add-Note "Note: The .env.local file with secrets lives on VM 108 at /home/zac/unifi-config-guard/.env.local and is not committed to git. It does not need to be on your laptop -- the dev server reads it directly."
Add-Gap

# STEP 8
Add-Heading1 "Step 8 -- Claude Code"
Add-Body "Claude Code should work automatically once Steps 2 and 3 are done. Open the project in VSCode and start Claude Code. It will load:"
Add-Bullet "C:\Users\User\CLAUDE.md -- homelab infrastructure context (via symlink to OneDrive)"
Add-Bullet "C:\Users\User\OneDrive - Simandl\UniFi Config Guard\CLAUDE.md -- RunState venture ontology"
Add-Bullet "C:\Users\User\.claude\projects\...\memory\ -- your persisted project memory (via symlink to OneDrive)"
Add-Gap
Add-Body "Claude can SSH directly to VM 108 using the same patterns as on the Gaming PC."
Add-Gap

# VERIFICATION CHECKLIST
Add-Heading1 "Verification Checklist"
Add-Body "Run through these before declaring the laptop fully set up:"
Add-Bullet "[ ] C:\Users\User\CLAUDE.md exists on laptop and shows homelab content"
Add-Bullet "[ ] C:\Users\User\.claude\ exists on laptop and memory files are visible"
Add-Bullet "[ ] ssh zac@192.168.10.108 connects without a password prompt"
Add-Bullet "[ ] VSCode opens the UniFi Config Guard folder from OneDrive"
Add-Bullet "[ ] Claude Code loads in VSCode and can read both CLAUDE.md files"
Add-Bullet "[ ] SSH tunnel to port 3000 works and dev server is reachable in browser"
Add-Bullet "[ ] Sign-in flow works (zachary@simandl.com.au via Entra)"
Add-Gap

# TROUBLESHOOTING
Add-Heading1 "Troubleshooting"
Add-Gap
Add-Heading2 "Symlink creation fails"
Add-Body "You must run PowerShell as Administrator. Right-click the PowerShell icon and select 'Run as administrator'."
Add-Gap
Add-Heading2 "SSH asks for a password even after copying the key"
Add-Body "The private key file permissions must be restricted to your user only. Run:"
Add-Code "icacls `"C:\Users\User\.ssh\id_ed25519`" /inheritance:r /grant:r `"$env:USERNAME`:R`""
Add-Gap
Add-Heading2 "Claude Code only loads one CLAUDE.md"
Add-Body "Claude Code walks up the directory tree from the project folder to the home directory, loading any CLAUDE.md it finds. Confirm the symlink at C:\Users\User\CLAUDE.md resolves correctly:"
Add-Code "Get-Content `"C:\Users\User\CLAUDE.md`" | Select-Object -First 3"
Add-Gap
Add-Heading2 "OneDrive has not synced yet"
Add-Body "Click the OneDrive icon in the system tray and check for pending sync. Large folders can take a few minutes on first sync."
Add-Gap
Add-Heading2 "Dev server not reachable in the browser"
Add-Body "Make sure the SSH tunnel terminal is still open and the npm run dev process is running on VM 108. The tunnel drops if the SSH session closes."
Add-Gap

# SAVE
$doc.SaveAs([ref]$outputPath, [ref]16)
$doc.Close()
$word.Quit()

Write-Host "Done: $outputPath"
