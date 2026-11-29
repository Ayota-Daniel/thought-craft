#!/usr/bin/env bash
set -euo pipefail
# The old runners supply the packaged .asar as argv[1]. The installed launcher selects it.
[[ "$1" == /usr/lib/obsidian/app.asar ]]
shift
args=()
profile=
for arg in "$@"; do
  case "$arg" in
    --no-sandbox) ;;
    --user-data-dir=*)
      profile=${arg#--user-data-dir=}
      args+=("$arg")
      ;;
    *) args+=("$arg") ;;
  esac
done
[[ -n "$profile" ]]
case "$(realpath "$profile")" in
  "$PWD"/.artifacts/*/profile) ;;
  *) exit 1 ;;
esac
flags="${XDG_CONFIG_HOME:-$HOME/.config}/obsidian/user-flags.conf"
if [[ -f "$flags" ]] && grep -v '^#' "$flags" | grep -Eq -- '--(no-sandbox|disable-setuid-sandbox|user-data-dir|remote-debugging)'; then
  echo 'Incompatible Obsidian user-flags.conf for this isolated run.' >&2
  exit 1
fi
cp "$M16R_OBSIDIAN_RUNTIME" "$profile/"
exec /usr/bin/obsidian "${args[@]}"
