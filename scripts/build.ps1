param(
  [switch]$Force,
  [switch]$Lean
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root 'build'
$dist = Join-Path $root 'dist'
$app = Join-Path $root 'app'
$vendor = Join-Path $root 'vendor'
$sevenZip = 'C:\Program Files\7-Zip\7z.exe'

if (-not (Test-Path -LiteralPath $sevenZip)) {
  throw "7-Zip not found: $sevenZip"
}

$electronZip = Join-Path $build 'electron-v11.5.0-win32-x64.zip'
$flash7z = Join-Path $vendor 'ChineseFlash-Patched-Win-34.0.0.376.7z'

New-Item -ItemType Directory -Force -Path $build, $vendor | Out-Null

if ($Force -or -not (Test-Path -LiteralPath $electronZip)) {
  & node (Join-Path $PSScriptRoot 'fetch.js') 'https://npmmirror.com/mirrors/electron/11.5.0/electron-v11.5.0-win32-x64.zip' $electronZip
  if ($LASTEXITCODE -ne 0) { throw 'electron download failed' }
}

if ($Force -or -not (Test-Path -LiteralPath $flash7z)) {
  & node (Join-Path $PSScriptRoot 'fetch.js') 'https://github.com/darktohka/clean-flash-builds/releases/download/v1.54/ChineseFlash-Patched-Win-34.0.0.376.7z' $flash7z
  if ($LASTEXITCODE -ne 0) { throw 'flash download failed' }
}

# 重新构建前把用户数据（cookie/登录/最近打开）挪出来，构建完放回去
$dataDir = Join-Path $dist 'data'
$dataBackup = Join-Path $build 'data-backup'
if (Test-Path -LiteralPath $dataDir) {
  if (Test-Path -LiteralPath $dataBackup) { Remove-Item -LiteralPath $dataBackup -Recurse -Force }
  Move-Item -LiteralPath $dataDir -Destination $dataBackup -Force
}

if (Test-Path -LiteralPath $dist) {
  Remove-Item -LiteralPath $dist -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $dist | Out-Null

& $sevenZip x -y -o"$dist" $electronZip
if ($LASTEXITCODE -ne 0) { throw 'electron extract failed' }

$flashDir = Join-Path $app 'flash'
New-Item -ItemType Directory -Force -Path $flashDir | Out-Null
& $sevenZip e -y -o"$flashDir" $flash7z 'flash64\pepflashplayer64_34_0_0_376.dll'
if ($LASTEXITCODE -ne 0) { throw 'flash extract failed' }

$resApp = Join-Path $dist 'resources\app'
if (Test-Path -LiteralPath $resApp) {
  Remove-Item -LiteralPath $resApp -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $resApp | Out-Null
Copy-Item -Path (Join-Path $app '*') -Destination $resApp -Recurse -Force
Remove-Item -LiteralPath (Join-Path $dist 'resources\default_app.asar') -Force -ErrorAction SilentlyContinue

$electronExe = Join-Path $dist 'electron.exe'
$gameCaseExe = Join-Path $dist 'GameCase.exe'
if (Test-Path -LiteralPath $electronExe) {
  Move-Item -LiteralPath $electronExe -Destination $gameCaseExe -Force
}

# 只保留中文/英文语言包，省 ~6MB
$locales = Join-Path $dist 'locales'
if (Test-Path -LiteralPath $locales) {
  Get-ChildItem -LiteralPath $locales -File |
    Where-Object { $_.Name -notin @('zh-CN.pak', 'en-US.pak') } |
    Remove-Item -Force -ErrorAction SilentlyContinue
}

# -Lean：去掉 SwiftShader/Vulkan 软件渲染兜底，再省 ~8MB（没有独显的机器会跑不起来）
if ($Lean) {
  foreach ($item in 'swiftshader', 'vk_swiftshader.dll', 'vk_swiftshader_icd.json', 'vulkan-1.dll') {
    Remove-Item -LiteralPath (Join-Path $dist $item) -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination (Join-Path $dist 'README.txt') -Force
Copy-Item -LiteralPath (Join-Path $root 'ROADMAP.md') -Destination (Join-Path $dist 'ROADMAP.txt') -Force
Copy-Item -LiteralPath (Join-Path $root 'tools\selftest.bat') -Destination (Join-Path $dist '自检.bat') -Force
Copy-Item -LiteralPath (Join-Path $root 'tools\清缓存.bat') -Destination (Join-Path $dist '清理缓存.bat') -Force

function New-Shortcut([string]$name, [string]$arguments) {
  $path = Join-Path $dist $name
  try {
    $ws = New-Object -ComObject WScript.Shell
    $sc = $ws.CreateShortcut($path)
    $sc.TargetPath = $gameCaseExe
    $sc.Arguments = $arguments
    $sc.WorkingDirectory = $dist
    $sc.IconLocation = (Join-Path $dist 'resources\app\icon.ico') + ',0'
    $sc.Save()
  } catch {
    Write-Warning "create shortcut $name failed: $($_.Exception.Message)"
  }
}

New-Shortcut '启动.lnk' ''
New-Shortcut '启动-火影OL.lnk' '--game'

# 用户数据放回原位
if (Test-Path -LiteralPath $dataBackup) {
  Move-Item -LiteralPath $dataBackup -Destination $dataDir -Force
}

$appSize = (Get-ChildItem -LiteralPath $dist -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -notlike "$dataDir*" } |
  Measure-Object Length -Sum).Sum / 1MB

Write-Host ("built: {0}" -f $dist)
Write-Host ("app size (不含 data): {0:N1}MB" -f $appSize)
