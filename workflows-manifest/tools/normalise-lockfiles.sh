#!/usr/bin/env bash
# Point bun.lock and uv.lock at the public registries for an install that cannot reach the
# developer's own package mirror, such as an image build. A URL stays when the app declares its
# registry in bunfig.toml, .npmrc or a pyproject.toml. Hashes stay, so the install checks every
# file.
#
#   bash tools/normalise-lockfiles.sh    # from the app root; rewrites each lockfile it finds there
set -euo pipefail

# A URL in a config file, up to the quote, bracket, brace, comma or space that ends it.
URL_PATTERN='https?://[^]"'"'"'[:space:],{}]+'

# The registry URLs the given .npmrc and bunfig.toml files set, space-separated. Only the settings
# that choose where packages come from count: comments and other settings are not registries, and
# keeping a firewall URL they mention would break the install.
# shellcheck disable=SC2016 # an awk program: its $ fields are awk's, not the shell's
REGISTRY_LINES='
# The line up to a "#" that is not inside a quoted string.
function uncommented(line,   i, c, quote, out) {
  quote = ""
  out = ""
  for (i = 1; i <= length(line); i++) {
    c = substr(line, i, 1)
    if (quote == "" && (c == "\"" || c == "\047")) quote = c
    else if (c == quote) quote = ""
    else if (quote == "" && c == "#") break
    out = out c
  }
  return out
}
FNR == 1 { section = "" }
/^[[:space:]]*[#;]/ { next }
/^[[:space:]]*\[/ {
  section = $0
  gsub(/[[:space:]]|#.*$/, "", section)
  next
}
{ line = uncommented($0) }
FILENAME ~ /(^|\/)\.npmrc$/ {
  if (line ~ /^[[:space:]]*(@[^:=[:space:]]+:)?registry[[:space:]]*=/) print line
  next
}
FILENAME ~ /(^|\/)bunfig\.toml$/ {
  if (section == "[install]" && line ~ /^[[:space:]]*registry[[:space:]]*=/) print line
  else if (section == "[install.scopes]" || section ~ /^\[install\.scopes\./) print line
  next
}
'
declared_urls() {
  local file files=()
  for file in "$@"; do
    [ -f "$file" ] && files+=("$file")
  done
  [ "${#files[@]}" -gt 0 ] || return 0
  awk "$REGISTRY_LINES" "${files[@]}" | grep -oE "$URL_PATTERN" | tr '\n' ' ' || true
}

# The index URLs the app's uv config sets, space-separated: uv.toml, the root pyproject.toml and the
# pyproject.toml of each workspace member. Other projects in the tree, such as an example or the
# vendored registry under .mistral, are not members, so their indexes are not the app's. Read with
# tomllib, as uv reads it, so every TOML spelling of a setting counts.
uv_declared_urls() {
  if ! python3 -c 'import tomllib' 2>/dev/null; then
    echo "normalise-lockfiles: reading the uv config needs Python 3.11 or later as python3" >&2
    return 1
  fi
  python3 - <<'PY'
import fnmatch
import glob
import os
import tomllib


def load(path):
    try:
        with open(path, "rb") as file:
            return tomllib.load(file)
    except FileNotFoundError:
        return None


def strings(value):
    values = value if isinstance(value, list) else [value]
    return [item for item in values if isinstance(item, str)]


def index_urls(uv):
    urls = []
    for key in ("default-index", "index-url", "extra-index-url", "find-links"):
        urls += strings(uv.get(key))
    urls += [index["url"] for index in uv.get("index", []) if isinstance(index, dict) and "url" in index]
    for source in (uv.get("sources") or {}).values():
        urls += [entry["url"] for entry in (source if isinstance(source, list) else [source]) if isinstance(entry, dict) and "url" in entry]
    return urls


urls = index_urls(load("uv.toml") or {})
root = load("pyproject.toml")
if root is not None:
    uv = root.get("tool", {}).get("uv", {})
    urls += index_urls(uv)
    workspace = uv.get("workspace", {})
    excluded = strings(workspace.get("exclude", []))
    for pattern in strings(workspace.get("members", [])):
        for member in sorted(glob.glob(pattern, recursive=True)):
            if not os.path.isdir(member) or any(fnmatch.fnmatch(member, exclude) for exclude in excluded):
                continue
            config = load(os.path.join(member, "pyproject.toml"))
            if config is not None:
                urls += index_urls(config.get("tool", {}).get("uv", {}))
print(" ".join(url for url in urls if isinstance(url, str)))
PY
}

# Shared by both programs. A URL is the app's when it sits under a URL the app's config names.
# Scheme and host compare without case, and user details and a trailing slash are ignored.
HELPERS='
function lower_origin(url,   i, rest, slash, origin) {
  i = index(url, "://")
  if (i == 0) return url
  rest = substr(url, i + 3)
  slash = index(rest, "/")
  origin = slash ? substr(rest, 1, slash - 1) : rest
  sub(/^.*@/, "", origin)
  return tolower(substr(url, 1, i + 2)) tolower(origin) (slash ? substr(rest, slash) : "")
}
function host(url,   h) {
  h = lower_origin(url)
  sub(/^[^:]*:\/\//, "", h)
  sub(/[\/?#].*$/, "", h)
  sub(/:[0-9]+$/, "", h)
  return h
}
# Whether the URL uses the standard port for its scheme: a public registry on another port is a mirror.
function standard_port(url,   o, port) {
  o = lower_origin(url)
  if (!match(o, /^[a-z]+:\/\/[^\/?#]*:[0-9]+([\/?#]|$)/)) return 1
  port = substr(o, 1, RLENGTH)
  sub(/[\/?#]$/, "", port)
  sub(/^.*:/, "", port)
  return (port == "443" && o ~ /^https:/) || (port == "80" && o ~ /^http:/)
}
# The URL without user details, query or fragment, for a message a build log keeps.
function redacted(url,   r) {
  r = url
  sub(/:\/\/[^\/@]*@/, "://", r)
  sub(/[?#].*$/, "", r)
  return r
}
function under_declared(url,   i, u) {
  u = lower_origin(url)
  sub(/\/+$/, "", u)
  u = u "/"
  for (i = 1; i <= n_declared; i++) if (index(u, declared[i]) == 1) return 1
  return 0
}
BEGIN {
  n = split(ENVIRON["NORMALISE_DECLARED"], raw, " ")
  for (i = 1; i <= n; i++) {
    u = lower_origin(raw[i])
    sub(/\/+$/, "", u)
    declared[++n_declared] = u "/"
  }
}
'

# bun.lock: an npm package entry is ["name@version", "<tarball URL>", {...}, "<integrity>"], with
# an empty URL for bun's default registry. Blanking a URL sends bun to its default registry.
# shellcheck disable=SC2016 # an awk program: its $ fields are awk's, not the shell's
BUN_PROGRAM='
/^  "packages": [{]/ { in_packages = 1 }
in_packages && match($0, /^[ \t]*"[^"]*"[ \t]*:[ \t]*\[[ \t]*"[^"]*"[ \t]*,[ \t]*"https?:\/\/[^"]*"/) {
  head = substr($0, 1, RSTART + RLENGTH - 1)
  match(head, /"https?:\/\/[^"]*"$/)
  url_start = RSTART
  url = substr(head, RSTART + 1, RLENGTH - 2)
  h = host(url)
  if (!((h == "registry.npmjs.org" || h == "registry.yarnpkg.com") && standard_port(url)) && !under_declared(url)) {
    $0 = substr(head, 1, url_start - 1) "\"\"" substr($0, length(head) + 1)
    moved++
  }
}
{ print }
END {
  if (moved) printf "normalise-lockfiles: bun.lock: %d packages now install from the default registry\n", moved > "/dev/stderr"
}
'

# uv.lock: a package locked from a registry the app does not declare moves to PyPI, along with every
# reference to that registry, and its sdist and wheels move to files.pythonhosted.org by the
# /packages/<blake2b path>/<file> path PyPI serves them under.
# shellcheck disable=SC2016 # an awk program, as above
UV_PROGRAM='
function public(url,   h) {
  h = host(url)
  return (h == "pypi.org" || h == "files.pythonhosted.org") && standard_port(url)
}
function mirrored(url) {
  return url ~ /^https?:\/\// && !public(url) && !under_declared(url)
}
function pypi_file(url,   path) {
  # A query or fragment belongs to the mirror, such as an access token, and PyPI needs neither.
  path = url
  sub(/[?#].*$/, "", path)
  if (match(path, /\/packages\/[0-9a-f][0-9a-f]\/[0-9a-f][0-9a-f]\/[0-9a-f]+\/[^\/]+$/))
    return "https://files.pythonhosted.org" substr(path, RSTART)
  printf "normalise-lockfiles: uv.lock: cannot place %s on files.pythonhosted.org: it has no PyPI /packages/ path\n", redacted(url) > "/dev/stderr"
  failed = 1
  exit 1
}
function move_registries(line,   out, start, len, url, part) {
  out = ""
  while (match(line, /registry = "[^"]*"/)) {
    start = RSTART
    len = RLENGTH
    url = substr(line, start + 12, len - 13)
    part = mirrored(url) ? "registry = \"https://pypi.org/simple\"" : substr(line, start, len)
    out = out substr(line, 1, start - 1) part
    line = substr(line, start + len)
  }
  return out line
}
function move_files(line,   out, start, len, url, part) {
  out = ""
  while (match(line, /url = "[^"]*"/)) {
    start = RSTART
    len = RLENGTH
    url = substr(line, start + 7, len - 8)
    part = public(url) ? substr(line, start, len) : "url = \"" pypi_file(url) "\""
    out = out substr(line, 1, start - 1) part
    line = substr(line, start + len)
  }
  return out line
}
/^\[/ { moved = 0; in_wheels = 0 }
/^source = [{] registry = "/ {
  match($0, /registry = "[^"]*"/)
  moved = mirrored(substr($0, RSTART + 12, RLENGTH - 13))
  packages += moved
}
{
  line = move_registries($0)
  if (moved && ($0 ~ /^sdist = [{]/ || $0 ~ /^wheels = \[/ || in_wheels)) line = move_files(line)
  if ($0 ~ /^wheels = \[/) in_wheels = $0 !~ /\][ \t]*$/
  else if ($0 ~ /^\]/) in_wheels = 0
  print line
}
END {
  if (failed) exit 1
  if (packages) printf "normalise-lockfiles: uv.lock: %d packages now install from PyPI\n", packages > "/dev/stderr"
}
'

# Rewrite one lockfile in place, when the app has it. A failed or interrupted rewrite leaves it
# untouched: the new lock is written beside it, then renamed over it.
rewrite() {
  local lock="$1" program="$2" urls="$3"
  [ -f "$lock" ] || return 0
  NORMALISE_TMP="$(mktemp "$lock.XXXXXX")"
  # mktemp makes the file private, so give it the lock's own permissions before the rename.
  cp -p "$lock" "$NORMALISE_TMP"
  if ! NORMALISE_DECLARED="$urls" awk "$HELPERS$program" "$lock" >"$NORMALISE_TMP"; then
    rm -f "$NORMALISE_TMP"
    return 1
  fi
  mv -f "$NORMALISE_TMP" "$lock"
}
NORMALISE_TMP=""
trap 'rm -f "$NORMALISE_TMP"' EXIT

if [ -f bun.lock ]; then
  rewrite bun.lock "$BUN_PROGRAM" "$(declared_urls bunfig.toml .npmrc)"
fi
if [ -f uv.lock ]; then
  # uv records the index each `[tool.uv.sources]` binding names, so the lock alone shows the app's
  # indexes before its members' pyproject.toml files are in place.
  py_urls="$(grep -oE 'index = "https?://[^"]+"' uv.lock | grep -oE "$URL_PATTERN" | tr '\n' ' ' || true)"
  py_urls="$py_urls $(uv_declared_urls)"
  rewrite uv.lock "$UV_PROGRAM" "$py_urls"
fi
