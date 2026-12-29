#!/usr/bin/env bash
# A fresh Android virtual device. No account, credentials or imported user files.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_USER_HOME="$RUNNER_TEMP/android-user"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
image="system-images;android-35;google_apis;x86_64"
sdkmanager --install "$image" > "$RUNNER_TEMP/sdk-install.log"
echo no | avdmanager create avd --name TimeKingTest --package "$image" --device pixel_6
if [[ ! -f "$ANDROID_AVD_HOME/TimeKingTest.ini" ]]; then
  ini=$(find "$HOME" "$RUNNER_TEMP" -name TimeKingTest.ini -print -quit)
  if [[ -z "$ini" ]]; then avdmanager list avd;exit 1;fi
  export ANDROID_AVD_HOME="$(dirname "$ini")"
fi
emulator -list-avds
if [[ ! -w /dev/kvm ]]; then sudo setfacl -m "u:$(id -un):rw" /dev/kvm; fi
adb start-server
emulator -avd TimeKingTest -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 -cores 2 > "$RUNNER_TEMP/emulator.log" 2>&1 &
emu=$!
trap 'kill "$emu" 2>/dev/null || true' EXIT
for i in {1..100}; do
  if ! kill -0 "$emu"; then tail -30 "$RUNNER_TEMP/emulator.log";exit 1;fi
  if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]]; then break; fi
  sleep 2
done
adb shell input keyevent 82
adb install out/TimeKing-1.0.0-beta.1.apk
pkg=com.hachngochai.timeking
adb shell am start -W -n "$pkg/.MainActivity"
for i in {1..12}; do
  if adb shell uiautomator dump /sdcard/window.xml >/dev/null && adb exec-out cat /sdcard/window.xml > "$RUNNER_TEMP/window.xml" &&
     grep -q 'TimeKing' "$RUNNER_TEMP/window.xml" && grep -q 'Quét ảnh' "$RUNNER_TEMP/window.xml"; then
    adb shell pidof "$pkg"
    echo 'PASS signed APK installed, app launched, TimeKing and photo tab rendered on API 35'
    exit 0
  fi
  sleep 2
done
adb logcat -b crash -d | tail -30
head -c 1400 "$RUNNER_TEMP/window.xml" || true
exit 1
