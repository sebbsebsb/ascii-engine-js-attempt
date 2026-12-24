# Small local web server used by play-windows.bat
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.csv'  = 'text/csv; charset=utf-8'
  '.ttf'  = 'font/ttf'
  '.mp3'  = 'audio/mpeg'
  '.wav'  = 'audio/wav'
}

function Open-Game($url) {
  Write-Host "Opening $url"
  if (-not $env:NO_BROWSER) { Start-Process $url }
}

# Stay on port 8000 when possible: saved games belong to the address they were made on.
$listener = $null
foreach ($port in 8000..8005) {
  $url = "http://localhost:$port/"
  $try = New-Object System.Net.HttpListener
  $try.Prefixes.Add($url)
  try {
    $try.Start()
    $listener = $try
    break
  } catch {
    # Port is busy. If it is this game, just open it.
    $page = ''
    try { $page = (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2).Content } catch { }
    if ("$page".Contains('<title>ASCII Engine</title>')) {
      Write-Host 'The game is already running.'
      Open-Game $url
      exit 0
    }
  }
}
if (-not $listener) {
  Write-Host 'Could not start the server: ports 8000-8005 are all busy.'
  exit 1
}

try {
  if ($port -ne 8000) { Write-Host "Note: port 8000 is busy, so saves made on port 8000 won't show up." }
  Open-Game $url
  Write-Host 'Keep this window open while you play. Close it to stop.'
  while ($true) {
    # Wait in short steps so Ctrl+C works
    $pending = $listener.GetContextAsync()
    while (-not $pending.Wait(200)) { }
    $context = $pending.Result
    $response = $context.Response
    try {
      $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $path) { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $path))
      # Only serve files inside the game folder
      if ($file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($file)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $type = $types[[IO.Path]::GetExtension($file).ToLower()]
        if (-not $type) { $type = 'application/octet-stream' }
        $response.ContentType = $type
        $response.Headers.Add('Cache-Control', 'no-cache')
        $response.ContentLength64 = $bytes.Length
        if ($context.Request.HttpMethod -ne 'HEAD') {
          $response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
      } else {
        $response.StatusCode = 404
      }
    } catch {
      # The browser cancelled a request; keep serving
    } finally {
      try { $response.Close() } catch { }
    }
  }
} finally {
  $listener.Close()
}
