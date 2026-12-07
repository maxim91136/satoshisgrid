#!/usr/bin/env bash
#
# SATOSHIS GRID - publish the GitHub release for the version in VERSION.
# Run by .github/workflows/release.yml (needs GH_TOKEN). Safe to run again:
# an existing release is left alone, nothing is deleted or overwritten.
#
set -euo pipefail

VERSION="$(tr -d '[:space:]' < VERSION)"
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "VERSION is not a plain x.y.z version: '$VERSION'" >&2
    exit 1
fi
TAG="v${VERSION}"

# Release notes: only this version's section of CHANGELOG.md
NOTES="$(mktemp)"
awk -v v="$VERSION" '
    $0 ~ "^## \\[" v "\\]" { on = 1; next }
    on && /^## \[/ { exit }
    on { print }
' CHANGELOG.md > "$NOTES"
if ! grep -q '[^[:space:]]' "$NOTES"; then
    echo "CHANGELOG.md has no section for ${VERSION}; not releasing." >&2
    exit 1
fi

# Title: "v2.1.0 - Deep Sea UI" when the heading carries a name after the date
NAME="$(grep -m1 "^## \[${VERSION}\]" CHANGELOG.md | sed -E 's/^## \[[^]]+\]( - [0-9-]+)?( - )?//')"
TITLE="$TAG${NAME:+ - $NAME}"

if gh release view "$TAG" >/dev/null 2>&1; then
    echo "Release $TAG already exists; nothing to do."
    exit 0
fi

gh release create "$TAG" --target "${GITHUB_SHA:-main}" --title "$TITLE" --notes-file "$NOTES" --latest
echo "Created release $TAG"
