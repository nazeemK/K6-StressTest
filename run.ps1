# Load .env and run k6. Usage: .\run.ps1 [script]
# Install k6 first: winget install k6   or https://dl.k6.io/msi/k6-latest-amd64.msi
# Example: .\run.ps1 stress.js   or   .\run.ps1 smoke.js
$script = if ($args[0]) { $args[0] } else { 'stress.js' }
$envFile = Join-Path $PSScriptRoot '.env'
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith('#')) {
      $eq = $line.IndexOf('=')
      if ($eq -gt 0) {
        $key = $line.Substring(0, $eq).Trim()
        $val = $line.Substring($eq + 1).Trim().Trim('"').Trim("'")
        Set-Item -Path "env:$key" -Value $val
      }
    }
  }
}
$k6Exe = 'C:\Program Files\k6\k6.exe'
if (-not (Test-Path $k6Exe)) { $k6Exe = 'k6' }
& $k6Exe run $script
