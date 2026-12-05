#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
B="${BUILD_TOOLS:?Set path to Android build-tools}"
P="${ANDROID_JAR:?Set path to Android platform android.jar}"
out="${1:-$PWD/aegora-ai-beta-v0.1.0.apk}"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/gen" "$scratch/classes" "$scratch/dex"
"$B/aapt2" compile --dir res -o "$scratch/compiled.zip"
"$B/aapt2" link -I "$P" --manifest AndroidManifest.xml --java "$scratch/gen" -o "$scratch/base.apk" "$scratch/compiled.zip"
mapfile -t srcs < <(find src "$scratch/gen" -name '*.java' | sort)
if command -v javac >/dev/null; then
  javac -encoding UTF-8 -source 8 -target 8 -classpath "$P" -d "$scratch/classes" "${srcs[@]}"
else
  java -jar "${ECJ_JAR:?Set the Eclipse Java compiler jar path or install javac}" -encoding UTF-8 -source 8 -target 8 -classpath "$P" -d "$scratch/classes" "${srcs[@]}"
fi
mapfile -t classes < <(find "$scratch/classes" -name '*.class' | sort)
"$B/d8" --min-api 24 --lib "$P" --output "$scratch/dex" "${classes[@]}"
python - "$scratch/base.apk" "$scratch/dex/classes.dex" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1],'a',compression=zipfile.ZIP_DEFLATED) as f:
    f.write(sys.argv[2],'classes.dex')
PY
"$B/zipalign" -f 4 "$scratch/base.apk" "$scratch/aligned.apk"
if [ -n "${UNSIGNED_APK_OUT:-}" ]; then cp "$scratch/aligned.apk" "$UNSIGNED_APK_OUT"; fi
signing_store="${BETA_KEYSTORE:?Provide the approved existing beta keystore}"
key_alias="${BETA_KEY_ALIAS:?Provide the approved signing alias}"
: "${BETA_KEYSTORE_PASSWORD:?Set the password using your secret manager}"
export BETA_KEYSTORE_PASSWORD
"$B/apksigner" sign --ks "$signing_store" --ks-key-alias "$key_alias" --ks-pass env:BETA_KEYSTORE_PASSWORD --key-pass env:BETA_KEYSTORE_PASSWORD --v4-signing-enabled false --out "$out" "$scratch/aligned.apk"
"$B/apksigner" verify --verbose --print-certs "$out"
"$B/zipalign" -c -v 4 "$out" | tail -n 1
"$B/aapt2" dump badging "$out"
sha256sum "$out"
