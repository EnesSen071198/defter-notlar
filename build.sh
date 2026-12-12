#!/bin/sh
# app.html (gövde) -> index.html (tam sayfa, PWA başlıklarıyla)
cd "$(dirname "$0")"
{
  printf '<!doctype html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n'
  printf '<meta name="color-scheme" content="light dark">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  printf '<meta name="theme-color" content="#fffdf9" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#1f2230" media="(prefers-color-scheme: dark)">\n'
  printf '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Noteberry">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n'
  printf '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="icons/icon-192.png">\n'
  printf '</head>\n<body>\n'
  cat app.html
  printf '\n</body>\n</html>\n'
} > index.html
date +%s > version.txt
