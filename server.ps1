param(
  [int]$Port = 8765,
  [string]$Root = $PSScriptRoot
)

$ErrorActionPreference = "Stop"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
  ".json" = "application/json; charset=utf-8"
  ".ico"  = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Serving $Root at $prefix"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) {
        $relPath = "index.html"
      }

      $fullRoot = [System.IO.Path]::GetFullPath($Root)
      $candidate = [System.IO.Path]::GetFullPath((Join-Path $fullRoot $relPath))

      if (-not $candidate.StartsWith($fullRoot, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
        $response.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
        $response.Close()
        continue
      }

      $ext = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }

      $response.StatusCode = 200
      $response.ContentType = $contentType
      if ($ext -eq ".jpg" -or $ext -eq ".jpeg" -or $ext -eq ".png") {
        $response.Headers["Cache-Control"] = "public, max-age=3600"
      } else {
        $response.Headers["Cache-Control"] = "no-cache"
      }

      $bytes = [System.IO.File]::ReadAllBytes($candidate)
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
      $response.Close()
    }
    catch {
      try {
        $response.StatusCode = 500
        $response.Close()
      } catch {}
    }
  }
}
finally {
  $listener.Stop()
  $listener.Close()
}
