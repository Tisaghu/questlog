# Builds the Questlog APK. Usage: powershell -ExecutionPolicy Bypass -File build-apk.ps1
$ErrorActionPreference = 'Stop'
$env:JAVA_HOME = "$env:USERPROFILE\AndroidDev\jdk21"
$env:ANDROID_HOME = "$env:USERPROFILE\AndroidDev\sdk"
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
Set-Location $PSScriptRoot
npm run build
if ($LASTEXITCODE -ne 0) { throw 'web build failed' }
npx cap sync android
if ($LASTEXITCODE -ne 0) { throw 'cap sync failed' }
Push-Location android
.\gradlew.bat assembleDebug --console=plain --no-daemon
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { throw 'gradle build failed' }
Copy-Item android\app\build\outputs\apk\debug\app-debug.apk Questlog.apk -Force
Write-Output "APK ready: $PSScriptRoot\Questlog.apk"
