@echo off
setlocal
chcp 65001 >nul
title 5 Noches en Lokal Andoni - Servidor Local

set "GAME_DIR=%~dp0"
set "NO_BROWSER=0"
if /I "%~1"=="--no-browser" set "NO_BROWSER=1"

echo ==================================================
echo   5 NOCHES EN LOKAL ANDONI - MODO LOCAL (3D)
echo ==================================================
echo Iniciando servidor local en tu ordenador...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "& { $root = [System.IO.Path]::GetFullPath($env:GAME_DIR); $tcp = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0); $tcp.Start(); $port = $tcp.LocalEndpoint.Port; $tcp.Stop(); $listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add('http://127.0.0.1:' + $port + '/'); $listener.Start(); $url = 'http://127.0.0.1:' + $port + '/index.html'; Write-Host ('Juego listo en: ' + $url) -ForegroundColor Green; Write-Host 'NO cierres esta ventana mientras juegas.' -ForegroundColor Yellow; Write-Host 'Cierra la ventana o pulsa Ctrl+C cuando termines.'; if ($env:NO_BROWSER -ne '1') { Start-Process $url }; $mime = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='application/javascript; charset=utf-8'; '.mjs'='application/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.svg'='image/svg+xml'; '.ico'='image/x-icon' }; try { while ($listener.IsListening) { $ctx = $listener.GetContext(); try { $reqPath = $ctx.Request.Url.AbsolutePath.TrimStart('/'); if ([string]::IsNullOrEmpty($reqPath)) { $reqPath = 'index.html' }; $safeRel = ($reqPath -replace '/', '\'); $candidate = [System.IO.Path]::GetFullPath((Join-Path $root $safeRel)); $resp = $ctx.Response; if ($candidate.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path $candidate -PathType Leaf)) { $ext = [System.IO.Path]::GetExtension($candidate).ToLower(); $resp.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }; $resp.Headers.Add('Cache-Control', 'no-cache'); $bytes = [System.IO.File]::ReadAllBytes($candidate); $resp.ContentLength64 = $bytes.Length; $resp.OutputStream.Write($bytes, 0, $bytes.Length) } else { $resp.StatusCode = 404 }; $resp.Close() } catch {} } } finally { $listener.Stop() } }"

if errorlevel 1 (
  echo.
  echo [ERROR] No se pudo iniciar el servidor local.
  pause
)
