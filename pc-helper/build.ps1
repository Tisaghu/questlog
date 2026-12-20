# Builds QuestlogPC.exe with the C# compiler that comes with Windows. Add -Install to (re)install and start it on this PC.
param([switch]$Install)
$ErrorActionPreference = 'Stop'
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$out = "$PSScriptRoot\bin"
New-Item -ItemType Directory -Force $out | Out-Null
$src = 'Tracker', 'Reminders', 'Link', 'Sensors', 'Sword', 'Popup', 'Program' | ForEach-Object { "$PSScriptRoot\$_.cs" }
$flags = '/nologo', '/codepage:65001', '/platform:anycpu', '/optimize+', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll', '/r:System.Web.Extensions.dll'
& $csc @flags /target:exe /main:Tests "/out:$out\tests.exe" @src "$PSScriptRoot\Tests.cs"
if ($LASTEXITCODE) { throw 'compile failed' }
& "$out\tests.exe"
if ($LASTEXITCODE) { throw 'tests failed' }
& $csc @flags /target:winexe "/out:$out\QuestlogPC.exe" @src
if ($LASTEXITCODE) { throw 'compile failed' }
if ($Install) {
  $dir = "$env:LOCALAPPDATA\QuestlogPC"
  $exe = "$dir\QuestlogPC.exe"
  New-Item -ItemType Directory -Force $dir | Out-Null
  Get-Process QuestlogPC -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | ForEach-Object { $_.Kill(); $_.WaitForExit() }
  Copy-Item "$out\QuestlogPC.exe" $exe -Force
  Start-Process $exe
  Write-Output "Installed: $exe"
}
Write-Output "Built: $out\QuestlogPC.exe"
