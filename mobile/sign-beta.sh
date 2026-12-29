#!/usr/bin/env bash
set -euo pipefail
bt="$ANDROID_HOME/build-tools/36.0.0"
app=TimeKing-1.0.0-beta.1.apk
tmp=$(mktemp -d "$RUNNER_TEMP/timeking.XXXXXXXX")
trap 'rm -f "$tmp/beta.p12" "$tmp/aligned.apk"' EXIT
mkdir -p out
"$bt/zipalign" -P 16 -f 4 android/app/build/outputs/apk/release/app-release-unsigned.apk "$tmp/aligned.apk"
export SIGN_PASS="$(openssl rand -hex 24)"
echo "::add-mask::$SIGN_PASS"
keytool -genkeypair -keystore "$tmp/beta.p12" -storetype PKCS12 -alias timeking \
  -keyalg RSA -keysize 3072 -validity 3650 -dname "CN=TimeKing Beta" \
  -storepass:env SIGN_PASS -keypass:env SIGN_PASS
"$bt/apksigner" sign --ks "$tmp/beta.p12" --ks-pass env:SIGN_PASS --ks-key-alias timeking \
  --v4-signing-enabled false --out "out/$app" "$tmp/aligned.apk"
unset SIGN_PASS
cd out
"$bt/apksigner" verify --verbose --print-certs "$app"
"$bt/zipalign" -c -P 16 4 "$app"
"$bt/aapt" dump badging "$app" > "$tmp/manifest.txt"
grep -E "^package: name='com.hachngochai.timeking' versionCode='10001' versionName='1.0.0-beta.1'" "$tmp/manifest.txt"
grep -E "^sdkVersion:'26'|^targetSdkVersion:|^native-code:|^uses-permission:|^launchable-activity:" "$tmp/manifest.txt"
if grep -q 'application-debuggable' "$tmp/manifest.txt"; then exit 1; fi
unzip -p "$app" assets/public/index.html > "$tmp/index.html"
cmp ../www/index.html "$tmp/index.html"
unzip -tq "$app" assets/public/native.js
sha256sum "$app" | tee "$app.sha256"
