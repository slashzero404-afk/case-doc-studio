# Windows: render the picture, build the stems, mix. Optional: -Vo path\to\voiceover.wav -Browser "C:\path\to\chrome.exe"
param([string]$Vo = '', [string]$Browser = '')
$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot\studio"
$extra = @(); if ($Browser) { $extra += @('--browser-executable', $Browser) }
npx.cmd remotion render src/index.ts Documentary out/documentary_raw.mp4 --muted --crf 17 @extra
Set-Location $PSScriptRoot
if ($Vo) { python tools\build_stems.py --vo $Vo } else { python tools\build_stems.py }
python tools\mix.py studio\out\case studio\out\documentary_raw.mp4 studio\out\final.mp4
