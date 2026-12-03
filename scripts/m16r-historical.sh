#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$(realpath "$0")")/.."
evidence="$(mktemp -d "$PWD/../evidence/historical-XXXXXX")"
export M16R_OBSIDIAN_RUNTIME="${M16R_OBSIDIAN_RUNTIME:-${XDG_CONFIG_HOME:-$HOME/.config}/obsidian/obsidian-1.15.1.asar}"
export OBSIDIAN_APP=/usr/lib/obsidian/app.asar
export OBSIDIAN_ELECTRON="$PWD/scripts/m16r-obsidian-launcher.sh"
export THOUGHTCRAFT_V8_FIXTURE="$PWD/.artifacts/m16r-historical-v8"
test -f "$M16R_OBSIDIAN_RUNTIME"
test -f "$THOUGHTCRAFT_V8_FIXTURE/.obsidian/plugins/thought-craft/data.json"

# Refuse to run from a synchronised folder: the suites create vaults under .artifacts/.
node --input-type=module -e "
import { realpathSync } from 'node:fs';
import { syncedFolders } from './scripts/obsidian-launch-guard.mjs';
const here = realpathSync('.');
for (const folder of await syncedFolders()) {
  if (here === folder || here.startsWith(folder + '/')) {
    console.error('Refusing to run inside the synchronised folder ' + folder);
    process.exit(1);
  }
}"

python3 - <<'PY'
import socket
with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM):
    pass
PY

# M11 Fresh asserts the retained 1.14.5 runtime. Other suites can use the local runtime.
if [[ -z "${THOUGHTCRAFT_TEST_RUNTIME_ASAR:-}" ]]; then
  retained="$(find "$PWD/../.." -path '*/profile/obsidian-1.14.5.asar' -print -quit)"
  if [[ -n "$retained" ]]; then
    export THOUGHTCRAFT_TEST_RUNTIME_ASAR="$retained"
  fi
fi

if ! npm run build > "$evidence/build.txt" 2>&1; then
  cat "$evidence/build.txt"
  exit 1
fi
if (( $# == 0 )); then
  set -- m6 m6-5 m6-6 m7 m8 m9 m10 m11-fresh m11-upgrade
fi
for milestone in "$@"; do
  case "$milestone" in
    m6|m6-5|m6-6|m7|m8|m9|m10|m11-fresh|m11-upgrade) ;;
    *) printf 'Unknown historical suite: %s\n' "$milestone" >&2; exit 2 ;;
  esac
done

rc=0
for milestone in "$@"; do
  printf 'M16R historique %s\n' "$milestone"
  script="scripts/smoke-$milestone.mjs"
  if [[ "$milestone" == m11-* && -z "${THOUGHTCRAFT_TEST_RUNTIME_ASAR:-}" ]]; then
    printf '%s\tblocked: missing historical ASAR\n' "$milestone" >> "$evidence/status.tsv"
    rc=1
    continue
  fi
  if [[ "$milestone" == m11-upgrade ]]; then
    if ! npm run prepare:m11:historical > "$evidence/prepare-m11.txt" 2>&1; then
      printf '%s\tblocked: historical preparation failed\n' "$milestone" >> "$evidence/status.tsv"
      rc=1
      continue
    fi
  fi
  start="$(mktemp "$evidence/since-XXXXXX")"
  runtime="$M16R_OBSIDIAN_RUNTIME"
  if [[ "$milestone" == m11-fresh ]]; then
    runtime="$THOUGHTCRAFT_TEST_RUNTIME_ASAR"
  fi
  if M16R_OBSIDIAN_RUNTIME="$runtime" node "$script" > "$evidence/$milestone.txt" 2>&1; then
    printf '%s\tpassed\n' "$milestone" >> "$evidence/status.tsv"
  else
    status=$?
    printf '%s\tfailed: %s\n' "$milestone" "$status" >> "$evidence/status.tsv"
    rc=1
  fi
  while IFS= read -r -d '' report; do
    cp "$report" "$evidence/$(basename "$(dirname "$report")")-$(basename "$report")"
  done < <(find .artifacts -maxdepth 2 -newer "$start" -type f \
    \( -name report.json -o -name failure.log -o -name process.log -o -name failure.png \) -print0)
  if grep -Eq 'process_singleton_posix|socket\(\).*Operation not permitted' "$evidence/$milestone.txt"; then
    break
  fi
done
printf 'Rapport %s\n' "$evidence"
exit "$rc"
