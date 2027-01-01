#!/bin/bash
# compila e instala la app de una página en el simulador
set -e
D=/tmp/SF.app; rm -rf $D; mkdir -p $D
cat > $D/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.diag.sf</string><key>CFBundleExecutable</key><string>SF</string><key>CFBundleName</key><string>SF</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>LSRequiresIPhoneOS</key><true/><key>UILaunchScreen</key><dict/><key>NSAppTransportSecurity</key><dict><key>NSAllowsArbitraryLoads</key><true/></dict><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string></array>
</dict></plist>
P
xcrun -sdk iphonesimulator swiftc -parse-as-library -O -target $(uname -m)-apple-ios17.0-simulator diag/app.swift -o $D/SF
codesign -s - --force $D
xcrun simctl install $(cat /tmp/udid) $D
