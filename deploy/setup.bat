@echo off
rem Starts the AnkitMart server, or updates it to the newest version. Safe to run again.
rem First fill in .env, and put the key file from Firebase in this folder.
rem Only one computer may run the server: with two, customers' orders go to two different databases.
rem To move it, follow "To move to another computer" in docs/deployment.md.
setlocal
cd /d "%~dp0"
set "hint="

where docker >nul 2>nul
if errorlevel 1 (
  set "why=Docker isn't installed. Install Docker Desktop, then run this again: https://docs.docker.com/get-started/get-docker/"
  goto stop
)
docker info >nul 2>nul
if errorlevel 1 (
  set "why=Docker isn't running. Open Docker Desktop, wait until it's ready, then run this again."
  goto stop
)
if not exist .env (
  set "why=The .env file is missing from this folder. Copy .env.example, name the copy .env and fill it in. Check that it isn't named .env.txt"
  goto stop
)

rem Firebase gives its key a long name.
if not exist firebase.json for %%f in (*firebase-adminsdk*.json) do if not exist firebase.json ren "%%f" firebase.json
if not exist firebase.json (
  set "why=Put the key file from Firebase in this folder: Project settings, Service accounts, Generate new private key."
  goto stop
)

rem Makes the two secrets if they are empty.
powershell -NoProfile -Command "$f = Join-Path (Get-Location) '.env'; $t = [IO.File]::ReadAllText($f); foreach ($n in 'JWT_SECRET', 'MINIO_PASSWORD') { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $t = $t -replace ('(?m)^' + $n + '=[ \t]*(?=\r?$)'), ($n + '=' + [BitConverter]::ToString($b).Replace('-', '').ToLower()) }; [IO.File]::WriteAllText($f, $t)"
if errorlevel 1 (
  set "why=Couldn't write the secrets to .env. Close it in other programs, then run this again."
  goto stop
)

docker compose config --quiet
if errorlevel 1 (
  set "why=Fill in the value named above in .env, then run this again."
  goto stop
)

rem The commit the API was built from, but only while it works: that's the version to go back to.
set "before="
for /f %%v in ('docker compose ps api --format "{{if eq .Health `healthy`}}{{.Label `org.opencontainers.image.revision`}}{{end}}" 2^>nul') do set "before=%%v"

docker compose pull
if errorlevel 1 (
  set "why=Couldn't download the server. Nothing was changed. Check the internet, and API_VERSION in .env if you set it, then run this again."
  goto stop
)
docker compose up -d --wait --wait-timeout 120
if errorlevel 1 goto notstarted

echo.
echo The first time, choose the admin login now. Later, just press Enter to keep the login you have:
echo typing a name here CHANGES the login, and logs the admin out of every phone and browser.
set "ADMIN_USERNAME="
set /p "ADMIN_USERNAME=New admin username (Enter = keep the login as it is): "
if not defined ADMIN_USERNAME goto done
set "ADMIN_PASSWORD="
set /p "ADMIN_PASSWORD=New admin password (at least 8 characters): "
docker compose exec -e ADMIN_USERNAME -e ADMIN_PASSWORD api node src/scripts/set-admin.ts
if errorlevel 1 (
  set "why=The admin login wasn't saved. Run this again to retry."
  goto stop
)

:done
for /f "tokens=1,* delims==" %%a in ('findstr /b "API_DOMAIN=" .env') do set "address=%%b"
set "pinned="
for /f "tokens=1,* delims==" %%a in ('findstr /b "API_VERSION=" .env') do set "pinned=%%b"
echo.
echo The server is running. Check it at https://%address%/health
if not defined ADMIN_USERNAME echo If there is no admin login yet, run this again and choose one.
if defined pinned echo Note: API_VERSION in .env keeps the server on version %pinned%. Remove that line to get updates again.
pause
exit /b 0

:notstarted
set "now="
for /f %%v in ('docker compose ps -a api --format "{{.Label `org.opencontainers.image.revision`}}" 2^>nul') do set "now=%%v"
if not defined before goto offline
if "%before%"=="%now%" goto offline
set "why=The new version didn't start, so the shop is offline. To go back to the one before, write this line in .env, then run this again: API_VERSION=sha-%before:~0,7%"
set "hint=To see why it didn't start: docker compose logs --tail 20 api tunnel"
goto stop

:offline
set "why=The server didn't start, so the shop is offline. To see why: docker compose logs --tail 20 api tunnel"
set "hint=The first time, check the values in .env, above all TUNNEL_TOKEN. After an update, see To go back in docs/deployment.md."
goto stop

:stop
echo.
echo %why%
if defined hint echo %hint%
pause
exit /b 1
