# Running Nautilus

Choose one deployment model. A static host serves personal ledgers from `dist/`. A Node server can also provide account sync and household sharing. Each user needs a stable origin and browser profile to reach existing local data.

## Start on one computer

Use the release ZIP or [build from source](../CONTRIBUTING.md). Run commands from the directory containing `compose.yaml`. Docker copies the prebuilt client into the image. The default Compose binding is loopback only.

```sh
docker compose config --quiet
docker compose up -d --build --wait
curl -fsS http://127.0.0.1:4173/healthz
```

Open [the local app](http://127.0.0.1:4173). Registration starts disabled. In a POSIX shell, run `ALLOW_SIGNUP=1 docker compose up -d --wait`, create the intended accounts, then run `ALLOW_SIGNUP=0 docker compose up -d --wait`. In PowerShell, set `$env:ALLOW_SIGNUP` to `"1"` or `"0"` before each Compose command. Keep the same project name and data volume across restarts. Removing the data volume removes server records.

| Setting | Meaning |
| --- | --- |
| `HOST`, `PORT` | Direct Node defaults to loopback on port 4173. The container listens internally on all interfaces. |
| `SYNC_DB` | Absolute path to SQLite on persistent storage. Leave unset for a local-only Node server. |
| `PUBLIC_ORIGIN` | Exact browser origin, including scheme and any nonstandard port. |
| `ALLOW_SIGNUP`, `MAX_ACCOUNTS` | Registration switch and account cap. Compose defaults to 0 and 100 respectively. |
| Partner credentials and webhook | See [server connections](../docs/settings.md#optional-server-connections). |

## HTTPS and phones

Use a dedicated hostname with DNS and TLS. Keep Node behind a reverse proxy. For example, set `PUBLIC_ORIGIN=https://ledger.example.org` for Compose and `NAUTILUS_HOST=ledger.example.org` for Caddy on the same machine. Start Caddy with [Caddyfile](Caddyfile) and expose only the proxy. Keep the client and API on one origin. Test sign-in and sync from a second browser. Avoid logging request bodies, cookies and credentials.

For static hosting, serve the contents of `dist/` at the site root with [Caddyfile.static](Caddyfile.static). Serve JavaScript and WebAssembly with their correct MIME types. Static hosting has no server database or household features.

## Kubernetes

Build and push the image to your registry. Replace the image reference in [kubernetes.yaml](kubernetes.yaml) with your immutable digest. Set the hostname, TLS secret and public origin. Verify the ingress class and storage class in your cluster. Provide optional credentials from a Secret, never a ConfigMap. Keep one replica and the Recreate strategy for this SQLite deployment. The process runs as UID 1000 and needs a writable data volume.

```sh
kubectl apply --dry-run=server -f deploy/kubernetes.yaml
kubectl apply -f deploy/kubernetes.yaml
kubectl rollout status deployment/nautilus
kubectl get pvc,pods,ingress
```

Restart the deployment after configuration-only changes. Plan a short outage when replacing the pod.

## Backup and recovery

Back up both the server and each personal ledger. The server snapshot includes household data and account metadata. It cannot capture unsynced browser edits. Restrict access to the snapshot and encrypt it before transferring or storing it off-site.

On the Compose host, use a POSIX shell with binary-safe redirection.

```sh
umask 077
snapshot="$HOME/nautilus-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
docker compose exec -T nautilus node deploy/database.mjs backup > "$snapshot.tmp" &&
  mv "$snapshot.tmp" "$snapshot" &&
  sha256sum "$snapshot" > "$snapshot.sha256"
```

Test recovery on an isolated machine with the matching image, an unused volume and port 4173 free. Set `snapshot` to the original file path or adjust the checksum file to match its new location. Start with registration disabled.

```sh
export COMPOSE_PROJECT_NAME=nautilus-restore
export PUBLIC_ORIGIN=http://127.0.0.1:4173 ALLOW_SIGNUP=0
sha256sum -c "$snapshot.sha256" &&
  docker compose run --rm -T --no-deps nautilus node deploy/database.mjs restore < "$snapshot" &&
  docker compose up -d --wait
```

The helper checks SQLite integrity, refuses an occupied destination and clears sessions on restore. Verify health, sign-in, ledger decryption and household access before switching traffic. For Kubernetes, use `kubectl exec deployment/nautilus -- node deploy/database.mjs backup` without a TTY. Restore with standard input on a maintenance pod using a new PVC. Stop the old writer before switching claims. Retain the original volume.

## Upgrade or roll back

Download encrypted personal backups, test a server restore and retain the prior image and configuration. Replace the prebuilt web and server files together. Run `docker compose up -d --build --wait` under the original project name. Close old tabs, reopen the same origin and compare a known balance on two devices. If rollback needs an older database schema, restore the matching snapshot to a fresh volume first. Save both sides of any sync conflict before selecting a winner.
