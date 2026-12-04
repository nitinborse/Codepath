# Move Programming LMS to Ubuntu with Docker

This procedure preserves the current Supabase users and progress by moving the
stopped Supabase Docker project and its data directory. It runs Supabase using
its existing Docker Compose stack and the LMS web app in a separate container.
The web app talks directly to Supabase; the current Fastify API is only a health
endpoint and is not required for LMS features.

The database copy requires the source WSL and Ubuntu host to use the same CPU
architecture (normally `x86_64`). Keep the original untouched until the Ubuntu
copy is verified. Supabase `.env` files contain secrets: transfer them only
over SSH and never commit or share the archive.

## 1. Install Docker on Ubuntu

Run these commands on the Ubuntu machine:

```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" |
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin openssh-server
sudo systemctl enable --now docker ssh
sudo usermod -aG docker "$USER"
```

Log out of Ubuntu and log back in so the Docker group change takes effect. The
Docker group grants root-equivalent access; only add trusted administrators.
Then verify:

```bash
docker --version
docker compose version
uname -m
```

The last command should report the same architecture as the source WSL Ubuntu
(`x86_64` for the usual Windows PC). Do not copy a raw PostgreSQL data directory
between different CPU architectures.

## 2. Prepare the source files on Windows/WSL

On the Windows PC, stop the LMS preview with `Ctrl+C`. Then stop Supabase so
PostgreSQL is fully shut down before its data files are archived:

```powershell
wsl.exe -d Ubuntu -- bash -lc "cd ~/supabase-local && sh run.sh stop"
```

Create a source-code archive without `.env`, generated files, or local password
files:

```powershell
wsl.exe -d Ubuntu -- bash -lc "tar --exclude=node_modules --exclude='*/node_modules' --exclude=dist --exclude='*/dist' --exclude=.env --exclude=.local --exclude=.git -czf ~/programming-lms.tar.gz -C /mnt/d/project programming-lms"
```

Archive the complete stopped Supabase project, including its Docker Compose
configuration, private `.env`, and database/storage volumes. The archive is
private and may be large:

```powershell
wsl.exe -d Ubuntu -- bash -lc 'cd ~ && sudo tar --numeric-owner -czf ~/supabase-local.tar.gz supabase-local && sudo chown "$(id -u):$(id -g)" ~/supabase-local.tar.gz && chmod 600 ~/supabase-local.tar.gz'
```

## 3. Transfer the archives to Ubuntu

On Ubuntu, find its SSH address and username:

```bash
ip -4 route get 1.1.1.1 | awk '{for (i=1; i<=NF; i++) if ($i=="src") {print $(i+1); exit}}'
whoami
```

From WSL on the Windows PC, securely copy both archives. Replace the example
username and address with the values from Ubuntu:

```bash
scp ~/programming-lms.tar.gz ~/supabase-local.tar.gz ubuntu-user@192.168.1.50:~/
```

## 4. Extract on Ubuntu

Run on Ubuntu. Do not extract over an existing `~/supabase-local` directory;
stop and back it up first if that path already exists.

```bash
tar -xzf ~/programming-lms.tar.gz -C "$HOME"
sudo tar --numeric-owner -xzf ~/supabase-local.tar.gz -C "$HOME"
sudo chown "$USER":"$USER" "$HOME/supabase-local" "$HOME/supabase-local/.env" "$HOME/supabase-local/run.sh"
sudo chmod 600 "$HOME/supabase-local/.env"
```

The numeric ownership on the database volume is intentionally preserved.
Do not recursively `chown` the Supabase data directory.

## 5. Set the Ubuntu LAN address

Run this on Ubuntu. It updates public Supabase URLs while preserving the
original private keys, passwords, user accounts, and database data:

```bash
set -eu
LAN_IP="$(ip -4 route get 1.1.1.1 | awk '{for (i=1; i<=NF; i++) if ($i=="src") {print $(i+1); exit}}')"
test -n "$LAN_IP"
cd "$HOME/supabase-local"
sed -i "s|^SUPABASE_PUBLIC_URL=.*|SUPABASE_PUBLIC_URL=http://${LAN_IP}:8001|" .env
sed -i "s|^API_EXTERNAL_URL=.*|API_EXTERNAL_URL=http://${LAN_IP}:8001/auth/v1|" .env
sed -i "s|^SITE_URL=.*|SITE_URL=http://${LAN_IP}:5173|" .env
sed -i "s|^ADDITIONAL_REDIRECT_URLS=.*|ADDITIONAL_REDIRECT_URLS=http://localhost:5173/**,http://${LAN_IP}:5173/**|" .env

ANON_KEY="$(grep '^ANON_KEY=' .env | cut -d= -f2-)"
test -n "$ANON_KEY"
printf 'VITE_SUPABASE_URL=http://%s:8001\nVITE_SUPABASE_ANON_KEY=%s\n' "$LAN_IP" "$ANON_KEY" > "$HOME/programming-lms/.env"
chmod 600 "$HOME/programming-lms/.env"
unset ANON_KEY
printf 'Configured LAN address: %s\n' "$LAN_IP"
```

The anon key is public client configuration. Never put `SERVICE_ROLE_KEY` in
the LMS `.env`, Docker build arguments, or web app.

## 6. Start both Docker stacks

Start Supabase from its own directory:

```bash
cd "$HOME/supabase-local"
sh run.sh start
sh run.sh status
```

Then build and start the LMS web container:

```bash
cd "$HOME/programming-lms"
docker compose up -d --build web
docker compose ps
```

The Docker build installs Node and pnpm inside a temporary build container;
they do not need to be installed on Ubuntu.

## 7. Verify and open the LMS

On Ubuntu:

```bash
curl -I http://localhost:5173/
docker compose logs --tail=50 web
```

Open `http://UBUNTU_LAN_IP:5173/` from a device on the same trusted network.
The Supabase API must also be reachable on port `8001`.

If UFW is active, allow only your trusted LAN subnet (replace the example
subnet with the actual one):

```bash
sudo ufw allow from 10.1.90.0/23 to any port 5173 proto tcp
sudo ufw allow from 10.1.90.0/23 to any port 8001 proto tcp
sudo ufw status
```

This local setup uses HTTP and is for a trusted LAN only. Do not expose it
directly to the public internet.

## 8. Stop services and clean up transfer archives

Stop the web container without deleting data:

```bash
cd "$HOME/programming-lms"
docker compose down
```

Stop Supabase:

```bash
cd "$HOME/supabase-local"
sh run.sh stop
```

After confirming the Ubuntu app and student records work, remove the temporary
archives from both machines. Never use `docker compose down -v` for this
migration; it can delete database volumes.

Do not run the Supabase migrations or seed file again on the copied database:
they are already present in the preserved data directory.
