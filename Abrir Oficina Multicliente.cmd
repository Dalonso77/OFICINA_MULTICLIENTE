@echo off
chcp 65001 >nul
title Abrir Oficina Multicliente
node "%~dp0servidor\abrir.mjs"
if errorlevel 1 pause
