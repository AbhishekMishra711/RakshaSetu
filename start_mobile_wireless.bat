@echo off
title RakshaSetu - Wireless React Native Mobile Console
color 0A
echo =====================================================================
echo  RAKSHA-SETU // TACTICAL MOBILE CLIENT (REACT NATIVE)
echo =====================================================================
echo.
echo  [1] Open Google Play Store on your Android phone:
echo      Install "Expo Go" (Free official React Native runtime)
echo.
echo  [2] Make sure your phone and PC are on the SAME WI-FI network.
echo.
echo  [3] Starting Metro Bundler... Once the QR code appears:
echo      Open "Expo Go" -> Tap "Scan QR Code" -> Point camera at screen.
echo.
echo =====================================================================
echo.
cd /d "%~dp0mobile"
npx expo start
