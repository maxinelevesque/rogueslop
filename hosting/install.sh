#!/bin/sh
# Install from the project root after building. No administrator access is needed.
set -eu
label=net.rogueslop.undercrypt
root="$HOME/Library/Application Support/Rogueslop"
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
test -s dist/index.html && test -s dist/main.js && test -s dist/Rogueslop.html || exit 1
umask 077
mkdir -p "$root" "$HOME/Library/LaunchAgents"
install -m 600 hosting/serve.mjs "$root/serve.mjs"
mkdir -p "$root/dist"
cp -R dist/assets "$root/dist/"
for file in main.js style.css three-LICENSE.txt Rogueslop.html index.html; do
  cp "dist/$file" "$root/dist/$file.new"
  mv "$root/dist/$file.new" "$root/dist/$file"
done
if [ ! -f "$plist" ]; then
  cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array>
    <string>$(command -v node)</string>
    <string>$root/serve.mjs</string>
  </array>
  <key>KeepAlive</key><true/>
  <key>ProcessType</key><string>Background</string>
</dict>
</plist>
PLIST
fi
plutil -lint "$plist"
if ! launchctl print "$domain/$label" >/dev/null 2>&1; then
  launchctl bootstrap "$domain" "$plist"
fi
