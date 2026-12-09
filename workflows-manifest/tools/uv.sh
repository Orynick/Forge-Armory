#!/usr/bin/env bash
# Run `uv` with this app's package-manager environment. When sourced, this wrapper prepares the
# same environment for all package-manager commands in the workspace.
#
# Public packages resolve from whatever index the machine gives uv, like any other installer: a
# UV_DEFAULT_INDEX or `uv.toml` mirror, or PyPI when the machine sets none. A lock taken through a
# mirror names that mirror. UV_EXTRA_INDEX_URL is blanked, not passed through: an extra index is
# searched before the default under `first-index`, so it would re-open the dependency-confusion
# surface an explicit source binding closes. AGENT is dropped because the workflows SDK reads that
# unprefixed name at import time, so a shell that exports it breaks every `uv run` that imports the
# SDK.
#
# Add or remove a dependency through this wrapper too: `bash tools/uv.sh add --package <member> <dep>`.
#
# Executed (`bash tools/uv.sh <args>`) -> strict mode, then exec uv. Sourced (by tools/install.sh, or
# by hand from bash or zsh) -> only export the environment and leave the caller's shell options alone:
# `set -e` in an interactive shell would close it on the next failing command. zsh has no BASH_SOURCE,
# so a sourced run there reads as "not executed" too.
_uv_sh_executed=0
if [ -n "${BASH_SOURCE[0]:-}" ] && [ "${BASH_SOURCE[0]}" = "$0" ]; then
  _uv_sh_executed=1
  set -euo pipefail
fi

export UV_EXTRA_INDEX_URL=""
unset AGENT

# Transport defaults for a slow PyPI proxy: such a proxy can take ~60 s on an index page (uv's
# default timeout is 30 s) and drops connections under uv's default 50 parallel downloads. These
# defaults survive it, at the cost of slower cold downloads on a fast network; set either variable
# in the environment to override it (an empty value takes the default, since uv rejects one).
export UV_CONCURRENT_DOWNLOADS="${UV_CONCURRENT_DOWNLOADS:-4}"
export UV_HTTP_TIMEOUT="${UV_HTTP_TIMEOUT:-120}"

# No package-index authentication is required for this audience.

# Executed directly (an NX `uv` target) -> run uv with this environment. Sourced (by
# tools/install.sh) -> only export the environment, so the caller's own `uv` and `bun install` share
# one credential set derived from a single pull token.
if [ "$_uv_sh_executed" = 1 ]; then
  unset _uv_sh_executed
  # `uv add` / `uv remove` write an index set by UV_DEFAULT_INDEX into the pyproject they edit, as
  # `[[tool.uv.index]] ... default = true`, which would commit this machine's mirror into the app.
  # UV_INDEX_URL selects the same index and is never written, so hand the mirror over under that
  # name. The subcommand is the first argument that is neither an option nor the value of one of uv's
  # global options that take a value (`-v add`, `--directory <dir> add`), so `uv run add` is no edit.
  _uv_sh_edits=0
  _uv_sh_skip=0
  for _uv_sh_arg in "$@"; do
    if [ "$_uv_sh_skip" = 1 ]; then
      _uv_sh_skip=0
      continue
    fi
    case "$_uv_sh_arg" in
      --color | --allow-insecure-host | --trusted-host | --directory | --project | --config-file | \
        --cache-dir | --python-preference | --python-fetch | --preview-features)
        _uv_sh_skip=1
        ;;
      --) break ;;
      -*) ;;
      add | remove)
        _uv_sh_edits=1
        break
        ;;
      *) break ;;
    esac
  done
  if [ "$_uv_sh_edits" = 1 ] && [ -n "${UV_DEFAULT_INDEX:-}" ]; then
    # UV_INDEX_URL takes no name: uv reads `<name>=<url>` as named when `<name>` has no `:`. A named
    # mirror's credentials live in UV_INDEX_<NAME>_USERNAME / _PASSWORD (the name upper-cased, each
    # other character turned into `_`), which a nameless index never reads, so they move into the
    # URL, percent-encoded; uv keeps them out of uv.lock. uv prefers them to any userinfo already in
    # the URL (a username alone included), so they replace it.
    _uv_sh_url=$UV_DEFAULT_INDEX
    _uv_sh_name=${UV_DEFAULT_INDEX%%=*}
    case "$_uv_sh_name" in
      "$UV_DEFAULT_INDEX" | *:*) ;;
      *)
        _uv_sh_url=${UV_DEFAULT_INDEX#*=}
        _uv_sh_var=$(printf '%s' "$_uv_sh_name" | LC_ALL=C tr '[:lower:]' '[:upper:]' | LC_ALL=C tr -c 'A-Z0-9' '_')
        eval "_uv_sh_user=\${UV_INDEX_${_uv_sh_var}_USERNAME-} _uv_sh_password=\${UV_INDEX_${_uv_sh_var}_PASSWORD-}"
        _uv_sh_authority=${_uv_sh_url#*://}
        _uv_sh_authority=${_uv_sh_authority%%/*}
        case "$_uv_sh_url" in
          *://*)
            if [ -n "$_uv_sh_user$_uv_sh_password" ]; then
              _uv_sh_userinfo=$(
                _UV_SH_USER=$_uv_sh_user _UV_SH_PASSWORD=$_uv_sh_password LC_ALL=C awk '
                  function encode(s,    out, c, i) {
                    out = ""
                    for (i = 1; i <= length(s); i++) {
                      c = substr(s, i, 1)
                      out = out (c ~ /[A-Za-z0-9._~-]/ ? c : sprintf("%%%02X", ord[c]))
                    }
                    return out
                  }
                  BEGIN {
                    for (i = 1; i < 256; i++) ord[sprintf("%c", i)] = i
                    printf "%s:%s", encode(ENVIRON["_UV_SH_USER"]), encode(ENVIRON["_UV_SH_PASSWORD"])
                  }'
              )
              _uv_sh_url="${_uv_sh_url%%://*}://$_uv_sh_userinfo@${_uv_sh_authority##*@}${_uv_sh_url#*://"$_uv_sh_authority"}"
            fi
            ;;
        esac
        ;;
    esac
    export UV_INDEX_URL="$_uv_sh_url"
    unset _uv_sh_url _uv_sh_name _uv_sh_var _uv_sh_user _uv_sh_password _uv_sh_authority _uv_sh_userinfo
  fi
  if [ "$_uv_sh_edits" = 1 ]; then
    unset UV_DEFAULT_INDEX
  fi
  unset _uv_sh_edits _uv_sh_skip _uv_sh_arg
  exec uv "$@"
fi
unset _uv_sh_executed
