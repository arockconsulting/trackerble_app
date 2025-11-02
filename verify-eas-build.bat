@echo off
REM Script de Verificacao para EAS Build
echo ==========================================
echo Verificando Configuracao para EAS Build
echo ==========================================
echo.

set ERRORS=0
set WARNINGS=0

echo [1/7] Verificando EAS CLI...
eas-cli --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] EAS CLI instalado
) else (
    echo [ERRO] EAS CLI nao encontrado. Execute: npm install -g eas-cli
    set /a ERRORS+=1
)

echo [2/7] Verificando package.json...
if exist package.json (
    echo [OK] package.json encontrado
) else (
    echo [ERRO] package.json nao encontrado
    set /a ERRORS+=1
)

echo [3/7] Verificando app.json...
if exist app.json (
    echo [OK] app.json encontrado
) else (
    echo [ERRO] app.json nao encontrado
    set /a ERRORS+=1
)

echo [4/7] Verificando eas.json...
if exist eas.json (
    echo [OK] eas.json encontrado
) else (
    echo [ERRO] eas.json nao encontrado
    set /a ERRORS+=1
)

echo [5/7] Verificando android/gradle.properties...
if exist android\gradle.properties (
    findstr /C:"kotlinVersion=2.1.20" android\gradle.properties >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [OK] Kotlin 2.1.20 configurado
    ) else (
        echo [AVISO] Kotlin version pode nao estar correto
        set /a WARNINGS+=1
    )
) else (
    echo [ERRO] android/gradle.properties nao encontrado
    set /a ERRORS+=1
)

echo [6/7] Verificando assets...
if exist assets\icon.png (
    echo [OK] Icon encontrado
) else (
    echo [AVISO] assets/icon.png nao encontrado
    set /a WARNINGS+=1
)

if exist assets\splash.png (
    echo [OK] Splash encontrado
) else (
    echo [AVISO] assets/splash.png nao encontrado
    set /a WARNINGS+=1
)

echo [7/7] Verificando node_modules...
if exist node_modules (
    echo [OK] node_modules encontrado
    echo Executando expo-doctor...
    call npx expo-doctor --quiet >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [OK] Expo Doctor passou
    ) else (
        echo [AVISO] Expo Doctor encontrou problemas
        set /a WARNINGS+=1
    )
) else (
    echo [ERRO] node_modules nao encontrado. Execute: npm install
    set /a ERRORS+=1
)

echo.
echo ==========================================
echo Resultado da Verificacao
echo ==========================================

if %ERRORS% EQU 0 (
    echo [SUCESSO] Projeto PRONTO para EAS Build!
    if %WARNINGS% GTR 0 (
        echo [AVISO] Mas ha %WARNINGS% avisos para revisar
    )
    echo.
    echo Proximos passos:
    echo   1. eas build --platform android --profile preview
    echo   2. Ou para producao: eas build --platform android --profile production
) else (
    echo [ERRO] Foram encontrados %ERRORS% erros que precisam ser corrigidos
    if %WARNINGS% GTR 0 (
        echo [AVISO] E %WARNINGS% avisos
    )
    exit /b 1
)

exit /b 0

