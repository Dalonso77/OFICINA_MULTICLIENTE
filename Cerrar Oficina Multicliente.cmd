@echo off
chcp 65001 >nul
title Cerrar Oficina Multicliente
node "%~dp0servidor\cerrar.mjs"
timeout /t 3 >nul 2>nul
