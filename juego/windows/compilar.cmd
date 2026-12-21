@echo off
cd /d "%~dp0.."
node herramientas\portable.cjs
if errorlevel 1 exit /b 1
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /out:"publicado\Pocket Chaos.exe" /win32icon:windows\bola.ico /reference:windows\Microsoft.Web.WebView2.Core.dll /reference:windows\Microsoft.Web.WebView2.WinForms.dll /resource:windows\Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll /resource:windows\Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll /resource:windows\WebView2Loader.dll,WebView2Loader.dll /resource:publicado\Jugar.html,Jugar.html windows\Juego.cs
