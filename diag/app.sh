#!/bin/bash
# un proyecto de Xcode con la app de una página y sus pruebas con toques, hecho con la gema xcodeproj
set -e
ruby -e 'require "xcodeproj"' 2>/dev/null || gem install --user-install xcodeproj --no-document | tail -1
rm -rf /tmp/P; mkdir -p /tmp/P; cp diag/app.swift diag/toques.swift /tmp/P/
cat > /tmp/P/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.diag.sf</string><key>CFBundleExecutable</key><string>$(EXECUTABLE_NAME)</string><key>CFBundleName</key><string>SF</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>LSRequiresIPhoneOS</key><true/><key>UILaunchScreen</key><dict/><key>NSAppTransportSecurity</key><dict><key>NSAllowsArbitraryLoads</key><true/></dict><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string><string>UIInterfaceOrientationLandscapeLeft</string><string>UIInterfaceOrientationLandscapeRight</string></array>
</dict></plist>
P
cat > /tmp/P/p.rb <<'R'
Dir[File.expand_path('~/.gem/ruby/*/gems/*/lib') ].each { |d| $LOAD_PATH << d }
require 'xcodeproj'
pr = Xcodeproj::Project.new('/tmp/P/SF.xcodeproj')
app = pr.new_target(:application, 'SF', :ios, '17.0')
ui = pr.new_target(:ui_test_bundle, 'SFUI', :ios, '17.0')
ui.add_dependency(app)
g = pr.main_group
app.add_file_references([g.new_file('/tmp/P/app.swift')])
ui.add_file_references([g.new_file('/tmp/P/toques.swift')])
app.build_configurations.each { |c| c.build_settings.merge!('INFOPLIST_FILE' => '/tmp/P/Info.plist', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.diag.sf', 'SWIFT_VERSION' => '5.0', 'CODE_SIGN_IDENTITY' => '-', 'CODE_SIGNING_REQUIRED' => 'NO', 'TARGETED_DEVICE_FAMILY' => '1', 'GENERATE_INFOPLIST_FILE' => 'NO') }
ui.build_configurations.each { |c| c.build_settings.merge!('PRODUCT_BUNDLE_IDENTIFIER' => 'com.diag.sfui', 'SWIFT_VERSION' => '5.0', 'TEST_TARGET_NAME' => 'SF', 'CODE_SIGN_IDENTITY' => '-', 'CODE_SIGNING_REQUIRED' => 'NO', 'TARGETED_DEVICE_FAMILY' => '1', 'GENERATE_INFOPLIST_FILE' => 'YES') }
pr.save
s = Xcodeproj::XCScheme.new
s.add_build_target(app)
s.add_test_target(ui)
s.set_launch_target(app)
s.save_as('/tmp/P/SF.xcodeproj', 'SF', true)
R
ruby /tmp/P/p.rb
xcodebuild build-for-testing -project /tmp/P/SF.xcodeproj -scheme SF -destination "id=$(cat /tmp/udid)" -derivedDataPath /tmp/DD 2>&1 | tail -5
