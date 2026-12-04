# Run Programming LMS on Wi-Fi

The app is served at `http://10.1.90.95:5173` for devices on the same trusted
Wi-Fi. This guide assumes the project, Supabase database, migrations, and local
accounts are already set up.

Use the production preview for Wi-Fi. Do not expose `pnpm dev:web`; it serves
individual source files. The browser can still see the production JavaScript
bundle and the public Supabase anon key. Never put a service-role key in the
web app. Do not expose this local HTTP setup to the internet.

## One-time setup (or repeat if the Wi-Fi IP changes)

Open a normal PowerShell window:

```powershell
Set-Location D:\project\programming-lms
$lanIp = '10.1.90.95'
```

If the PC's IP has changed, replace the value above with this command's result:

```powershell
(Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi' |
  Where-Object { $_.IPAddress -notlike '169.254*' -and $_.IPAddress -notlike '127.*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)
```

Configure Supabase's LAN URLs:

```powershell
wsl.exe -d Ubuntu -- bash -lc "cd ~/supabase-local && sed -i 's|^SUPABASE_PUBLIC_URL=.*|SUPABASE_PUBLIC_URL=http://$lanIp`:8001|' .env && sed -i 's|^API_EXTERNAL_URL=.*|API_EXTERNAL_URL=http://$lanIp`:8001/auth/v1|' .env && sed -i 's|^SITE_URL=.*|SITE_URL=http://$lanIp`:5173|' .env && sed -i 's|^ADDITIONAL_REDIRECT_URLS=.*|ADDITIONAL_REDIRECT_URLS=http://localhost:5173/**,http://$lanIp`:5173/**|' .env && sh run.sh recreate"
```

Set the web app's URL and anon key. This does not print the key:

```powershell
$anonKey = (wsl.exe -d Ubuntu -- bash -lc "grep '^ANON_KEY=' ~/supabase-local/.env").Trim() -replace '^ANON_KEY=', ''
if ([string]::IsNullOrWhiteSpace($anonKey)) { throw 'Could not read the Supabase anon key.' }
[System.IO.File]::WriteAllText("$PWD\.env", "VITE_SUPABASE_URL=http://${lanIp}:8001`r`nVITE_SUPABASE_ANON_KEY=$anonKey`r`n", [System.Text.UTF8Encoding]::new($false))
Remove-Variable anonKey
```

### Firewall (only if another device cannot connect)

The firewall command needs **Administrator** permission. Open PowerShell from
Start by choosing **Run as administrator**. Typing `powershell` in a normal
window does not grant administrator permission. Run this only once; if the rule
already exists, skip it. The subnet below matches this LAN; change it if yours
is different.

```powershell
New-NetFirewallRule -DisplayName "Programming LMS on trusted Wi-Fi" `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5173,8001 `
  -RemoteAddress 10.1.90.0/23 -Profile Private
```

## Start both services

Open one normal PowerShell window and paste this single command:

```powershell
Set-Location D:\project\programming-lms; wsl.exe -d Ubuntu -- bash -lc "cd ~/supabase-local && sh run.sh start"; if ($LASTEXITCODE -ne 0) { throw 'Supabase failed to start; check the error above.' }; pnpm build; if ($LASTEXITCODE -ne 0) { throw 'Build failed; check the error above.' }; pnpm serve:web
```

Keep that window open while using the app. It starts Supabase, builds the
production web app, then runs the preview server. On another device, visit:

```text
http://10.1.90.95:5173/
```

The command stays running while the web server is active. If it reports that
port 5173 is already in use, an app server may already be running; do not start
a second copy. Stop the old server with `Ctrl+C` in its window first.

## Stop

Press `Ctrl+C` in the PowerShell window to stop the web preview. To stop
Supabase as well, run:

```powershell
wsl.exe -d Ubuntu -- bash -lc "cd ~/supabase-local && sh run.sh stop"
```
