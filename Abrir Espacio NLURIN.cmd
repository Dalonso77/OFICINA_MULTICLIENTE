@echo off
chcp 65001 >nul
title Abrir Espacio NLURIN
node "%~dp0servidor\abrir.mjs" nlurin
if errorlevel 1 pause
