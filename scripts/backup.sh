#!/usr/bin/env bash
# Configurable backup (ttnb#395 / V2-18).
#
# Configuration (environment variables, or a .env file next to this script's repo root):
#   BACKUP_DIR          Local backup root            (default: ./backups)
#   RETENTION_DAYS      Keep backups this many days  (default: 7)
#   BACKUP_REMOTE       Optional rsync target, e.g. user@host:/srv/backups.
#                       Empty = keep copies only on this server.
#   DB_MODE             bundled | external           (default: bundled)
#                       external = enterprise SQL Server backs itself up;
#                       this script then only archives attachments.
#   MSSQL_CONTAINER     Bundled container name       (default: internal-payment-mssql)
#   DB_DATABASE         Database name                (default: InternalPayment)
#   DB_PASSWORD         SA password (bundled mode)
#   UPLOADS_VOLUME      Docker volume with attachments (default: internal-payment_uploads_data)
#
# Example cron (admin only):
#   0 2 * * * cd /opt/internal-payment && BACKUP_REMOTE=backup@nas:/srv/ip-backups ./scripts/backup.sh >> backups/backup.log 2>&1
set -euo pipefail

retention_days="${RETENTION_DAYS:-7}"
 backup_dir="${BACKUP_DIR:-./backups}"
 remote="${BACKUP_REMOTE:-}"
 db_mode="${DB_MODE:-bundled}"
 container="${MSSQL_CONTAINER:-internal-payment-mssql}"
 database="${DB_DATABASE:-InternalPayment}"
 uploads_volume="${UPLOADS_VOLUME:-internal-payment_uploads_data}"

stamp="$(date +%Y%m%d-%H%M%S)"
out_dir="${backup_dir}/${stamp}"
mkdir -p "${out_dir}"

echo "[backup] ${stamp} -> ${out_dir} (db_mode=${db_mode})"

if [ "${db_mode}" = "bundled" ]; then
  : "${DB_PASSWORD:?DB_PASSWORD must be set for bundled database backup}"
  docker exec "${container}" /opt/mssql-tools18/bin/sqlcmd \
    -S localhost -U sa -P "${DB_PASSWORD}" -C \
    -Q "BACKUP DATABASE [${database}] TO DISK = '/var/opt/mssql/backups/backup-${stamp}.bak' WITH INIT, COMPRESSION;"
  docker cp "${container}:/var/opt/mssql/backups/backup-${stamp}.bak" "${out_dir}/database.bak"
  echo "[backup] database.bak done"
else
  echo "[backup] external DB mode: database backup is the enterprise policy, skipped"
fi

if docker volume inspect "${uploads_volume}" >/dev/null 2>&1; then
  docker run --rm -v "${uploads_volume}:/data:ro" -v "${out_dir}:/out" \
    alpine tar czf /out/attachments.tgz -C /data . 2>/dev/null || \
    echo "[backup] WARNING: attachments volume empty or tar failed"
  echo "[backup] attachments.tgz done"
else
  echo "[backup] attachments volume ${uploads_volume} not found, skipped"
fi

# Prune local backups older than retention.
find "${backup_dir}" -maxdepth 1 -type d -name "20*" -mtime "+${retention_days}" -exec rm -rf {} + 2>/dev/null || true

if [ -n "${remote}" ]; then
  rsync -az "${out_dir}/" "${remote}/${stamp}/"
  rsync -az --delete --max-delete=0 "${backup_dir}/" "${remote}/" 2>/dev/null || true
  echo "[backup] copied to ${remote}/${stamp}"
fi

echo "[backup] complete: ${out_dir}"
