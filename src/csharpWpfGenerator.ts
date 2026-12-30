import { InstallerEffectConfig } from './effectsConfig';

export type NativePlatformType = 'steam' | 'xbox' | 'ubisoft' | 'epic' | 'gog' | 'ea';

export type BrandLogoPlacement = 'bottom-left' | 'top-left' | 'banner-bottom-right';

export interface NativeCSharpOptions {
  gameName: string;
  author: string;
  authorLink: string;
  gameVersion: string;
  translationVersion: string;
  translationLink: string;
  validationPath: string;
  selectedPlatforms: NativePlatformType[];
  platformPaths: Record<NativePlatformType, string>;
  steamAppId: string;
  installRelativePath: string;
  useExtraFile: boolean;
  extraFileName: string;
  extraFileDest: string;
  usePostTool: boolean;
  postToolFolder: string;
  postToolScript: string;
  promptPostTool: boolean;
  useNoobTool: boolean;
  noobToolExecutable: string;
  fullWindowBackground: boolean;
  bannerPosition: { x: number; y: number };
  hasBanner: boolean;
  hasQrCode: boolean;
  hasAudio: boolean;
  hasBrandLogo?: boolean;
  brandLogoPlacement?: BrandLogoPlacement;
  brandLogoSize?: number;
  brandLogoOpacity?: number;
  colorBg: string;
  colorSurface: string;
  colorAccent: string;
  textColorMain: string;
  textColorSecondary: string;
  colorTextTitle: string;
  colorTextLink: string;
  colorTextStatus: string;
  colorTextButton: string;
  colorTextButtonPrimary: string;
  colorTextBadge: string;
  supportText: string;
  changelog: string;
  enableThankYouModule: boolean;
  thankYouText: string;
  iban: string;
  effects: InstallerEffectConfig;
  language: 'sk' | 'cz';
  t: Record<string, string>;
}

function escapeXml(unsafe: string): string {
  return (unsafe || '').replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case "'": return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

function escapeCSharpString(str: string): string {
  return (str || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeCSharpVerbatim(str: string): string {
  return (str || '').replace(/"/g, '""');
}

function lightenWpfHex(hexRaw: string, factor: number): string {
  const clean = (hexRaw || '3E4B37').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const rBase = parseInt(full.slice(0, 2), 16) || 62;
  const gBase = parseInt(full.slice(2, 4), 16) || 75;
  const bBase = parseInt(full.slice(4, 6), 16) || 55;
  const r = Math.min(255, Math.round(rBase + (255 - rBase) * factor));
  const g = Math.min(255, Math.round(gBase + (255 - gBase) * factor));
  const b = Math.min(255, Math.round(bBase + (255 - bBase) * factor));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

function sanitizeVersionNumber(versionStr: string): string {
  const nums = (versionStr || '').match(/\d+/g);
  if (!nums || nums.length === 0) return '1.0.0.0';
  const parts = [
    nums[0] || '1',
    nums[1] || '0',
    nums[2] || '0',
    nums[3] || '0',
  ].map((n) => {
    const v = parseInt(n, 10);
    return isNaN(v) ? '0' : String(Math.min(65534, Math.max(0, v)));
  });
  return parts.join('.');
}

export function generateSafeExeBaseName(gameName: string): string {
  const cleaned = (gameName || 'Preklad')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'Preklad';
}

/**
 * Generates clean Windows PE AssemblyInfo.cs metadata (reduces AV false positives).
 */
export function generateAssemblyInfoCs(opts: NativeCSharpOptions): string {
  const ver = sanitizeVersionNumber(opts.translationVersion);
  const title = escapeCSharpString(`${opts.gameName || 'Game'} - Preklad Installer`);
  const desc = escapeCSharpString(`Komunitný preklad hry ${opts.gameName || 'Game'} (${opts.translationVersion || 'v1.0'})`);
  const company = escapeCSharpString(opts.author || 'Community Translator');
  const product = escapeCSharpString(`${opts.gameName || 'Game'} Localization Installer`);
  const year = new Date().getFullYear();
  const copyright = escapeCSharpString(`Copyright (c) ${year} ${opts.author || 'Community Translator'}`);

  return `using System.Reflection;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("${title}")]
[assembly: AssemblyDescription("${desc}")]
[assembly: AssemblyConfiguration("Release")]
[assembly: AssemblyCompany("${company}")]
[assembly: AssemblyProduct("${product}")]
[assembly: AssemblyCopyright("${copyright}")]
[assembly: AssemblyTrademark("")]
[assembly: AssemblyCulture("")]
[assembly: ComVisible(false)]
[assembly: AssemblyVersion("${ver}")]
[assembly: AssemblyFileVersion("${ver}")]
`;
}

/**
 * Generates a clean Windows 10/11 DPI-aware app.manifest with safe asInvoker execution level.
 */
export function generateAppManifest(opts: NativeCSharpOptions): string {
  const safeId = generateSafeExeBaseName(opts.gameName);
  return `<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="${safeId}.Installer"/>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v2">
    <security>
      <requestedPrivileges xmlns="urn:schemas-microsoft-com:asm.v3">
        <requestedExecutionLevel level="asInvoker" uiAccess="false" />
      </requestedPrivileges>
    </security>
  </trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <!-- Windows 10 and Windows 11 -->
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" />
      <!-- Windows 8.1 -->
      <supportedOS Id="{1f676c76-80e1-4239-95bb-83d0f6d0da78}" />
      <!-- Windows 7 -->
      <supportedOS Id="{35138b9a-5d96-4fbd-8e2d-a2440225f93a}" />
    </application>
  </compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
    </windowsSettings>
  </application>
</assembly>
`;
}

/**
 * Generates the zero-install 1-click Windows build script using Microsoft's built-in csc.exe.
 */
export function generateBuildExeBatchScript(opts: NativeCSharpOptions): string {
  const exeName = `${generateSafeExeBaseName(opts.gameName)}_Preklad_Installer.exe`;
  const isCz = opts.language === 'cz';

  return `@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title ${isCz ? 'Vytvoření nativního 1-souborového .EXE instalátoru' : 'Vytvorenie natívneho 1-súborového .EXE inštalátora'}

echo ============================================================================
echo   AEGIS PATCHER STUDIO - ${isCz ? 'NATIVNI C# WPF .EXE KOMPILATOR' : 'NATIVNY C# WPF .EXE KOMPILATOR'}
echo ============================================================================
echo.

set "FW64=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319"
set "FW32=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319"
set "FWDIR="

if exist "%FW64%\\csc.exe" (
    set "FWDIR=%FW64%"
) else if exist "%FW32%\\csc.exe" (
    set "FWDIR=%FW32%"
)

if "%FWDIR%"=="" (
    echo [CHYBA] ${isCz ? 'Vestaveny .NET Framework 4.x kompilator nebyl nalezen.' : 'Vstavany .NET Framework 4.x kompilator nebol najdeny.'}
    pause
    exit /b 1
)

if not exist "%~dp0payload.zip" (
    echo [CHYBA] ${isCz ? 'Chybi soubor payload.zip ve stejne slozce!' : 'Chyba subor payload.zip v rovnakej zlozke!'}
    pause
    exit /b 1
)

set "OUTEXE=%~dp0${exeName}"
echo [1/2] ${isCz ? 'Kompiluji cisty nativni Windows WPF .EXE...' : 'Kompilujem cisty nativny Windows WPF .EXE...'}
echo       Kompilator: %FWDIR%\\csc.exe
echo.

"%FWDIR%\\csc.exe" /nologo /target:winexe /platform:anycpu /optimize+ /utf8output ^
  /win32icon:"%~dp0app.ico" ^
  /win32manifest:"%~dp0app.manifest" ^
  /resource:"%~dp0payload.zip",AegisPayload.zip ^
  /reference:"%FWDIR%\\WPF\\PresentationFramework.dll" ^
  /reference:"%FWDIR%\\WPF\\PresentationCore.dll" ^
  /reference:"%FWDIR%\\WPF\\WindowsBase.dll" ^
  /reference:"%FWDIR%\\System.Xaml.dll" ^
  /reference:"%FWDIR%\\System.IO.Compression.dll" ^
  /reference:"%FWDIR%\\System.IO.Compression.FileSystem.dll" ^
  /reference:"%FWDIR%\\System.Windows.Forms.dll" ^
  /reference:"%FWDIR%\\System.Drawing.dll" ^
  /reference:"%FWDIR%\\System.Core.dll" ^
  /reference:"%FWDIR%\\System.dll" ^
  /out:"%OUTEXE%" ^
  "%~dp0Program.cs" "%~dp0AssemblyInfo.cs"

if errorlevel 1 (
    echo.
    echo [CHYBA] ${isCz ? 'Kompilace selhala. Zkontrolujte chybovou zpravu vyse.' : 'Kompilacia zlyhala. Skontrolujte chybovu spravu vyssie.'}
    pause
    exit /b 1
)

for %%A in ("%OUTEXE%") do set "EXESIZE=%%~zA"
set /a "EXEMB=!EXESIZE! / 1048576"
echo [2/2] ${isCz ? 'HOTOVO! Jeden cisty .EXE instalator byl uspesne vytvoren:' : 'HOTOVO! Jeden cisty .EXE instalator bol uspesne vytvoreny:'}
echo.
echo       ${exeName}  (!EXEMB! MB / !EXESIZE! B)
echo.
echo       ${isCz ? 'Hracum staci poslat pouze tento jeden .exe soubor.' : 'Hracom staci poslat iba tento jeden .exe subor.'}
echo ============================================================================
echo.
set /p "RUNNOW=${isCz ? 'Chcete novy .EXE instalator hned otestovat? [A/N]: ' : 'Chcete novy .EXE instalator hned otestovat? [A/N]: '}"
if /i "%RUNNOW%"=="A" start "" "%OUTEXE%"
if /i "%RUNNOW%"=="Y" start "" "%OUTEXE%"
exit /b 0
`;
}

/**
 * Generates concise README_EXE.txt explaining the 1-click build and anti-AV tips.
 */
export function generateNativeExeReadme(opts: NativeCSharpOptions): string {
  const exeName = `${generateSafeExeBaseName(opts.gameName)}_Preklad_Installer.exe`;
  const isCz = opts.language === 'cz';

  if (isCz) {
    return `====================================================================
  NATIVNÍ 1-SOUBOROVÝ C# WPF .EXE BUILD - ${opts.gameName}
====================================================================

JAK VYTVOŘIT FINÁLNÍ .EXE (BEZ INSTALACE DALŠÍCH PROGRAMŮ):
1. Rozbalte celý tento ZIP archiv do prázdné složky na Windows.
2. Dvakrát klikněte na soubor "Vytvorit_EXE.bat".
3. Windows použije svůj vestavěný oficiální Microsoft C# kompilátor
   a během ~2 sekund vytvoří jediný soubor:
   -> ${exeName}

CO OBSAHUJE VÝSLEDNÝ .EXE SOUBOR:
- Všechny soubory překladu, banner, QR kód i zvuk uložené přímo uvnitř.
- Přesný váš WPF design a luxusní animace průběhu (60 FPS na pozadí).
- Žádný PowerShell, žádný cmd.exe ani rozbalování do %TEMP% (čisté pro AV).
- Plná Windows PE metadata, vlastní ikona a bezpečný manifest (asInvoker).

TIP PRO WINDOWS SMARTSCREEN:
Nový nepodepsaný .exe soubor může u prvních hráčů zobrazit modré okno
SmartScreen ("Neznámý vydavatel"). Pokud chcete upozornění minimalizovat:
- Můžete výsledný .exe zdarma nahlásit Microsoftu jako legitimní software na:
  https://www.microsoft.com/en-us/wdsi/filesubmission
- Případně jej podepsat vlastním Code Signing certifikátem (signtool.exe).
`;
  }

  return `====================================================================
  NATÍVNY 1-SÚBOROVÝ C# WPF .EXE BUILD - ${opts.gameName}
====================================================================

AKO VYTVORIŤ FINÁLNY .EXE (BEZ INŠTALÁCIE ĎALŠÍCH PROGRAMOV):
1. Rozbaľte celý tento ZIP archív do prázdnej zložky na Windows.
2. Dvakrát kliknite na súbor "Vytvorit_EXE.bat".
3. Windows použije svoj vstavaný oficiálny Microsoft C# kompilátor
   a počas ~2 sekúnd vytvorí jediný súbor:
   -> ${exeName}

ČO OBSAHUJE VÝSLEDNÝ .EXE SÚBOR:
- Všetky súbory prekladu, banner, QR kód aj zvuk uložené priamo vnútri.
- Presný váš WPF dizajn a luxusné animácie priebehu (60 FPS na pozadí).
- Žiadny PowerShell, žiadny cmd.exe ani rozbaľovanie do %TEMP% (čisté pre AV).
- Plné Windows PE metadáta, vlastná ikona a bezpečný manifest (asInvoker).

TIP PRE WINDOWS SMARTSCREEN:
Nový nepodpísaný .exe súbor môže u prvých hráčov zobraziť modré okno
SmartScreen ("Neznámy vydavateľ"). Ak chcete upozornenia minimalizovať:
- Výsledný .exe môžete zadarmo nahlásiť Microsoftu ako legitímny softvér na:
  https://www.microsoft.com/en-us/wdsi/filesubmission
- Prípadne ho podpísať vlastným Code Signing certifikátom (signtool.exe).
`;
}

/**
 * Generates strict C# 5.0 WPF Program.cs compatible with built-in Windows csc.exe (.NET Framework 4.x).
 * Zero PowerShell, zero temp-file extraction, direct in-memory ZipArchive streaming.
 */
export function generateNativeCSharpWpfCode(opts: NativeCSharpOptions): string {
  const t = opts.t;
  const activeEffects = opts.effects;
  const eName = escapeXml(opts.gameName || 'Nová Hra');
  const eAuthor = escapeXml(opts.author || 'Flego');
  const eGameVersion = escapeXml(opts.gameVersion || 'v1.0');
  const eTranVersion = escapeXml(opts.translationVersion || 'v1.0');
  const eColorMain = escapeXml(opts.textColorMain || '#F5F7F2');
  const eColorSecondary = escapeXml(opts.textColorSecondary || '#919B82');
  const eColorBg = escapeXml(opts.colorBg || '#111111');
  const eColorSurface = escapeXml(opts.colorSurface || '#222222');
  const eColorAccent = escapeXml(opts.colorAccent || '#3E4B37');
  const eColorTitle = escapeXml(opts.colorTextTitle || eColorMain);
  const eColorLink = escapeXml(opts.colorTextLink || eColorSecondary);
  const eColorStatus = escapeXml(opts.colorTextStatus || eColorSecondary);
  const eColorButton = escapeXml(opts.colorTextButton || eColorMain);
  const eColorButtonPrimary = escapeXml(opts.colorTextButtonPrimary || eColorMain);
  const eColorBadge = escapeXml(opts.colorTextBadge || eColorMain);

  const bgHex = eColorBg.replace('#', '');
  const bgSolid = `#FF${bgHex}`;
  const bgSemiTrans = `#EE${bgHex}`;
  const bgHover = '#44000000';
  const accentHex = eColorAccent.replace('#', '');
  const accentHover = `#4C${accentHex}`;
  const accentTrackBorder = `#55${accentHex}`;
  const accentMidLight = lightenWpfHex(accentHex, 0.38);
  const accentBrightCore = lightenWpfHex(accentHex, 0.7);
  const progressStyle = activeEffects.progressBarStyle || 'luxury-sheen';
  const showBrandLogo = Boolean(opts.hasBrandLogo);
  const logoPlacement: BrandLogoPlacement = opts.brandLogoPlacement || 'bottom-left';
  const rawLogoHeight = Math.max(24, Math.min(72, Math.round(opts.brandLogoSize || 38)));
  const logoHeight = logoPlacement === 'bottom-left' ? Math.min(34, rawLogoHeight) : rawLogoHeight;
  const logoOpacityNum = Math.max(0.25, Math.min(1, (opts.brandLogoOpacity ?? 92) / 100));
  const logoOpacityStr = logoOpacityNum.toFixed(2);
  const logoMaxWidth = logoPlacement === 'bottom-left' ? 112 : 160;
  const brandLogoImageXaml = (marginAttr: string, hAlign: string, vAlign: string, extraAttrs: string = '') => `<Image Name="BrandLogoImage" Height="${logoHeight}" MaxWidth="${logoMaxWidth}" Stretch="Uniform" HorizontalAlignment="${hAlign}" VerticalAlignment="${vAlign}" Margin="${marginAttr}" Opacity="${logoOpacityStr}" Cursor="Hand" RenderTransformOrigin="0.5,0.5" RenderOptions.BitmapScalingMode="HighQuality" ToolTip="${eAuthor}"${extraAttrs}>
                <Image.Effect>
                    <DropShadowEffect Color="#FF000000" Direction="270" ShadowDepth="2" BlurRadius="10" Opacity="0.55"/>
                </Image.Effect>
            </Image>`;

  const eSupportText = escapeXml(opts.supportText || t.supportTextInput || 'Podpora');
  const trimmedChangelog = (opts.changelog || '').trim();
  const hasChangelog = trimmedChangelog.length > 0;
  const eChangelog = escapeXml(trimmedChangelog);
  const eThankYouText = escapeXml(opts.thankYouText || '');
  const eIban = escapeXml(opts.iban || '');

  const orderedPlatforms: NativePlatformType[] = (
    ['steam', 'xbox', 'ubisoft', 'epic', 'gog', 'ea'] as NativePlatformType[]
  ).filter((p) => opts.selectedPlatforms.includes(p));

  const allActiveValidationPaths = Array.from(
    new Set(
      [
        ...orderedPlatforms.map((p) => (opts.platformPaths[p] || '').trim()),
        (opts.validationPath || '').trim(),
      ].filter(Boolean)
    )
  );
  const eValidationDisplay = escapeXml(
    allActiveValidationPaths.join(' | ') || opts.validationPath || ''
  );

  const scriptInstallerTitle = (t.scriptInstallerTitle || 'Inštalácia Prekladu: {name}').replace(
    '{name}',
    eName
  );

  const progressIndicatorMotionXaml =
    progressStyle === 'luxury-sheen'
      ? `
                                <Rectangle Width="110" HorizontalAlignment="Left" IsHitTestVisible="False" RenderTransformOrigin="0.5,0.5">
                                    <Rectangle.Fill>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#9AFFFFFF" Offset="0.5"/>
                                            <GradientStop Color="#00FFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Rectangle.Fill>
                                    <Rectangle.RenderTransform>
                                        <TransformGroup>
                                            <SkewTransform AngleX="-24"/>
                                            <TranslateTransform x:Name="SheenTx" X="-140"/>
                                        </TransformGroup>
                                    </Rectangle.RenderTransform>
                                    <Rectangle.Triggers>
                                        <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                            <BeginStoryboard>
                                                <Storyboard RepeatBehavior="Forever">
                                                    <DoubleAnimation Storyboard.TargetName="SheenTx" Storyboard.TargetProperty="X" From="-140" To="560" Duration="0:0:1.85">
                                                        <DoubleAnimation.EasingFunction>
                                                            <CubicEase EasingMode="EaseInOut"/>
                                                        </DoubleAnimation.EasingFunction>
                                                    </DoubleAnimation>
                                                </Storyboard>
                                            </BeginStoryboard>
                                        </EventTrigger>
                                    </Rectangle.Triggers>
                                </Rectangle>
                                <Border Width="9" HorizontalAlignment="Right" CornerRadius="4" IsHitTestVisible="False">
                                    <Border.Background>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#EEFFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Border.Background>
                                </Border>`
      : progressStyle === 'liquid-energy'
        ? `
                                <Rectangle Width="180" HorizontalAlignment="Left" IsHitTestVisible="False">
                                    <Rectangle.Fill>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#B5FFFFFF" Offset="0.5"/>
                                            <GradientStop Color="#00FFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Rectangle.Fill>
                                    <Rectangle.RenderTransform>
                                        <TranslateTransform x:Name="LiquidTx" X="-180"/>
                                    </Rectangle.RenderTransform>
                                    <Rectangle.Triggers>
                                        <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                            <BeginStoryboard>
                                                <Storyboard RepeatBehavior="Forever">
                                                    <DoubleAnimation Storyboard.TargetName="LiquidTx" Storyboard.TargetProperty="X" From="-180" To="560" Duration="0:0:2.1">
                                                        <DoubleAnimation.EasingFunction>
                                                            <SineEase EasingMode="EaseInOut"/>
                                                        </DoubleAnimation.EasingFunction>
                                                    </DoubleAnimation>
                                                </Storyboard>
                                            </BeginStoryboard>
                                        </EventTrigger>
                                    </Rectangle.Triggers>
                                </Rectangle>
                                <Border x:Name="EnergyTip" Width="12" HorizontalAlignment="Right" CornerRadius="5" IsHitTestVisible="False">
                                    <Border.Background>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#FFFFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Border.Background>
                                    <Border.Triggers>
                                        <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                            <BeginStoryboard>
                                                <Storyboard RepeatBehavior="Forever" AutoReverse="True">
                                                    <DoubleAnimation Storyboard.TargetName="EnergyTip" Storyboard.TargetProperty="Opacity" From="0.5" To="1.0" Duration="0:0:0.9"/>
                                                </Storyboard>
                                            </BeginStoryboard>
                                        </EventTrigger>
                                    </Border.Triggers>
                                </Border>`
        : progressStyle === 'kinetic-stripes'
          ? `
                                <Rectangle IsHitTestVisible="False">
                                    <Rectangle.Fill>
                                        <DrawingBrush TileMode="Tile" Viewport="0,0,24,24" ViewportUnits="Absolute" Viewbox="0,0,24,24" ViewboxUnits="Absolute">
                                            <DrawingBrush.Drawing>
                                                <GeometryDrawing Brush="#48FFFFFF">
                                                    <GeometryDrawing.Geometry>
                                                        <PathGeometry Figures="M 0,24 L 12,24 L 24,0 L 12,0 Z"/>
                                                    </GeometryDrawing.Geometry>
                                                </GeometryDrawing>
                                            </DrawingBrush.Drawing>
                                            <DrawingBrush.Transform>
                                                <TranslateTransform x:Name="StripeTx" X="0"/>
                                            </DrawingBrush.Transform>
                                        </DrawingBrush>
                                    </Rectangle.Fill>
                                    <Rectangle.Triggers>
                                        <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                            <BeginStoryboard>
                                                <Storyboard RepeatBehavior="Forever">
                                                    <DoubleAnimation Storyboard.TargetName="StripeTx" Storyboard.TargetProperty="X" From="0" To="24" Duration="0:0:0.75"/>
                                                </Storyboard>
                                            </BeginStoryboard>
                                        </EventTrigger>
                                    </Rectangle.Triggers>
                                </Rectangle>
                                <Border Width="8" HorizontalAlignment="Right" CornerRadius="4" IsHitTestVisible="False">
                                    <Border.Background>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#CCFFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Border.Background>
                                </Border>`
          : '';

  const xamlMarkup = `<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="${scriptInstallerTitle}" Height="460" Width="540"
        WindowStartupLocation="CenterScreen"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        UseLayoutRounding="True"
        SnapsToDevicePixels="True"
        TextOptions.TextFormattingMode="Display"
        TextOptions.TextRenderingMode="ClearType"
        RenderOptions.BitmapScalingMode="HighQuality">
    <Window.Resources>
        <Style TargetType="Button">
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="UseLayoutRounding" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Grid x:Name="BtnRoot" SnapsToDevicePixels="True">
                            <Border x:Name="border" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="6" SnapsToDevicePixels="True"/>
                            <Grid x:Name="BtnFxHost" ClipToBounds="True" IsHitTestVisible="False">
                                <Border Height="${activeEffects.glassmorphismBlur ? '12' : '9'}" VerticalAlignment="Top" CornerRadius="6,6,0,0">
                                    <Border.Background>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                                            <GradientStop Color="${activeEffects.glassmorphismBlur ? '#24FFFFFF' : '#14FFFFFF'}" Offset="0.0"/>
                                            <GradientStop Color="#00FFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Border.Background>
                                </Border>
                                <Border x:Name="BtnBottomBevel" Height="2" VerticalAlignment="Bottom" CornerRadius="0,0,6,6" Background="#30000000"/>
                                <Border x:Name="BtnHoverGlow" CornerRadius="6" Background="#FFFFFFFF" Opacity="0"/>
                                <Border x:Name="BtnPressedLayer" CornerRadius="6" Background="#FF000000" Opacity="0"/>
                                ${activeEffects.hoverGlowShimmer ? `<Rectangle x:Name="BtnSheen" Width="76" HorizontalAlignment="Left" Opacity="0" RenderTransformOrigin="0.5,0.5">
                                    <Rectangle.Fill>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00FFFFFF" Offset="0.0"/>
                                            <GradientStop Color="#72FFFFFF" Offset="0.5"/>
                                            <GradientStop Color="#00FFFFFF" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Rectangle.Fill>
                                    <Rectangle.RenderTransform>
                                        <TransformGroup>
                                            <SkewTransform AngleX="-22"/>
                                            <TranslateTransform x:Name="BtnSheenTx" X="-95"/>
                                        </TransformGroup>
                                    </Rectangle.RenderTransform>
                                </Rectangle>` : ''}
                                <Border x:Name="BtnHoverRim" CornerRadius="6" BorderBrush="#99FFFFFF" BorderThickness="1" Opacity="0.14"/>
                            </Grid>
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" Margin="{TemplateBinding Padding}" RecognizesAccessKey="True"/>
                        </Grid>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Trigger.EnterActions>
                                    <BeginStoryboard>
                                        <Storyboard>
                                            <DoubleAnimation Storyboard.TargetName="BtnHoverGlow" Storyboard.TargetProperty="Opacity" To="0.12" Duration="0:0:0.17">
                                                <DoubleAnimation.EasingFunction>
                                                    <CubicEase EasingMode="EaseOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>
                                            <DoubleAnimation Storyboard.TargetName="BtnHoverRim" Storyboard.TargetProperty="Opacity" To="0.52" Duration="0:0:0.17">
                                                <DoubleAnimation.EasingFunction>
                                                    <CubicEase EasingMode="EaseOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>${activeEffects.hoverGlowShimmer ? `
                                            <DoubleAnimation Storyboard.TargetName="BtnSheenTx" Storyboard.TargetProperty="X" From="-95" To="230" Duration="0:0:0.56">
                                                <DoubleAnimation.EasingFunction>
                                                    <CubicEase EasingMode="EaseOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>
                                            <DoubleAnimation Storyboard.TargetName="BtnSheen" Storyboard.TargetProperty="Opacity" From="0.92" To="0.0" Duration="0:0:0.56"/>` : ''}
                                        </Storyboard>
                                    </BeginStoryboard>
                                </Trigger.EnterActions>
                                <Trigger.ExitActions>
                                    <BeginStoryboard>
                                        <Storyboard>
                                            <DoubleAnimation Storyboard.TargetName="BtnHoverGlow" Storyboard.TargetProperty="Opacity" To="0.0" Duration="0:0:0.20">
                                                <DoubleAnimation.EasingFunction>
                                                    <CubicEase EasingMode="EaseOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>
                                            <DoubleAnimation Storyboard.TargetName="BtnHoverRim" Storyboard.TargetProperty="Opacity" To="0.14" Duration="0:0:0.20">
                                                <DoubleAnimation.EasingFunction>
                                                    <CubicEase EasingMode="EaseOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>
                                        </Storyboard>
                                    </BeginStoryboard>
                                </Trigger.ExitActions>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Trigger.EnterActions>
                                    <BeginStoryboard>
                                        <Storyboard>
                                            <DoubleAnimation Storyboard.TargetName="BtnPressedLayer" Storyboard.TargetProperty="Opacity" To="0.16" Duration="0:0:0.06"/>
                                            <DoubleAnimation Storyboard.TargetName="BtnBottomBevel" Storyboard.TargetProperty="Opacity" To="0.15" Duration="0:0:0.06"/>
                                        </Storyboard>
                                    </BeginStoryboard>
                                </Trigger.EnterActions>
                                <Trigger.ExitActions>
                                    <BeginStoryboard>
                                        <Storyboard>
                                            <DoubleAnimation Storyboard.TargetName="BtnPressedLayer" Storyboard.TargetProperty="Opacity" To="0.0" Duration="0:0:0.12"/>
                                            <DoubleAnimation Storyboard.TargetName="BtnBottomBevel" Storyboard.TargetProperty="Opacity" To="1.0" Duration="0:0:0.12"/>
                                        </Storyboard>
                                    </BeginStoryboard>
                                </Trigger.ExitActions>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="BtnRoot" Property="Opacity" Value="0.42"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style TargetType="TextBox">
            <Setter Property="CaretBrush" Value="${eColorMain}"/>
            <Setter Property="SelectionBrush" Value="${eColorAccent}"/>
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="TextBox">
                        <Border x:Name="TbBorder" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}" BorderThickness="{TemplateBinding BorderThickness}" CornerRadius="6" SnapsToDevicePixels="True">
                            <ScrollViewer x:Name="PART_ContentHost" Focusable="False" HorizontalScrollBarVisibility="Hidden" VerticalScrollBarVisibility="Hidden" VerticalAlignment="Center" Margin="2,0,2,0"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="TbBorder" Property="BorderBrush" Value="${accentMidLight}"/>
                            </Trigger>
                            <Trigger Property="IsKeyboardFocused" Value="True">
                                <Setter TargetName="TbBorder" Property="BorderBrush" Value="${eColorAccent}"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style TargetType="ProgressBar">
            <Setter Property="SnapsToDevicePixels" Value="True"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ProgressBar">
                        <Border x:Name="PART_Track" CornerRadius="5" Background="{TemplateBinding Background}" BorderBrush="${accentTrackBorder}" BorderThickness="1" SnapsToDevicePixels="True">
                            <Grid x:Name="PART_TrackFx" ClipToBounds="True">
                                <Border x:Name="PART_Indicator" HorizontalAlignment="Left" CornerRadius="4">
                                    <Grid x:Name="PART_IndicatorFx" ClipToBounds="True">
                                        <Border CornerRadius="4">
                                            <Border.Background>
                                                <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                                    <GradientStop Color="${eColorAccent}" Offset="0.0"/>
                                                    <GradientStop Color="${accentMidLight}" Offset="0.68"/>
                                                    <GradientStop Color="${progressStyle === 'classic-clean' ? accentMidLight : accentBrightCore}" Offset="1.0"/>
                                                </LinearGradientBrush>
                                            </Border.Background>
                                        </Border>
                                        <Border Height="4" VerticalAlignment="Top" CornerRadius="4,4,0,0" IsHitTestVisible="False">
                                            <Border.Background>
                                                <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                                                    <GradientStop Color="#4CFFFFFF" Offset="0.0"/>
                                                    <GradientStop Color="#06FFFFFF" Offset="1.0"/>
                                                </LinearGradientBrush>
                                            </Border.Background>
                                        </Border>${progressIndicatorMotionXaml}
                                    </Grid>
                                </Border>
                                <Border x:Name="IndeterminateBar" Width="150" HorizontalAlignment="Left" CornerRadius="4" Visibility="Collapsed" IsHitTestVisible="False">
                                    <Border.Background>
                                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,0">
                                            <GradientStop Color="#00${accentHex}" Offset="0.0"/>
                                            <GradientStop Color="${accentBrightCore}" Offset="0.5"/>
                                            <GradientStop Color="#00${accentHex}" Offset="1.0"/>
                                        </LinearGradientBrush>
                                    </Border.Background>
                                    <Border.RenderTransform>
                                        <TranslateTransform x:Name="IndetTx" X="-160"/>
                                    </Border.RenderTransform>
                                </Border>
                            </Grid>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsIndeterminate" Value="True">
                                <Setter TargetName="PART_Indicator" Property="Visibility" Value="Collapsed"/>
                                <Setter TargetName="IndeterminateBar" Property="Visibility" Value="Visible"/>
                                <Trigger.EnterActions>
                                    <BeginStoryboard x:Name="IndetAnim">
                                        <Storyboard RepeatBehavior="Forever">
                                            <DoubleAnimation Storyboard.TargetName="IndetTx" Storyboard.TargetProperty="X" From="-160" To="520" Duration="0:0:1.35">
                                                <DoubleAnimation.EasingFunction>
                                                    <SineEase EasingMode="EaseInOut"/>
                                                </DoubleAnimation.EasingFunction>
                                            </DoubleAnimation>
                                        </Storyboard>
                                    </BeginStoryboard>
                                </Trigger.EnterActions>
                                <Trigger.ExitActions>
                                    <StopStoryboard BeginStoryboardName="IndetAnim"/>
                                </Trigger.ExitActions>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>
    <Border Name="MainWindowBorder" CornerRadius="12" Background="${eColorBg}" RenderTransformOrigin="0.5,0.5" SnapsToDevicePixels="True">
        <Grid>
            <Grid>
                <Grid.Clip>
                    <RectangleGeometry RadiusX="12" RadiusY="12" Rect="0,0,540,460"/>
                </Grid.Clip>
                <Grid.RowDefinitions>
                    <RowDefinition Height="140"/>
                    <RowDefinition Height="*"/>
                </Grid.RowDefinitions>

                <Border Grid.Row="0" ${opts.fullWindowBackground ? 'Grid.RowSpan="2"' : ''} ClipToBounds="True">
                    <Image Name="BannerImage" Stretch="UniformToFill" RenderOptions.BitmapScalingMode="HighQuality" HorizontalAlignment="${opts.bannerPosition.x < 33 ? 'Left' : opts.bannerPosition.x > 66 ? 'Right' : 'Center'}" VerticalAlignment="${opts.bannerPosition.y < 33 ? 'Top' : opts.bannerPosition.y > 66 ? 'Bottom' : 'Center'}"/>
                </Border>
                <Rectangle Grid.Row="0" ${opts.fullWindowBackground ? 'Grid.RowSpan="2"' : ''} IsHitTestVisible="False">
                    <Rectangle.Fill>
                        <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                            <GradientStop Color="#00${bgHex}" Offset="0.0"/>
                            <GradientStop Color="${opts.fullWindowBackground ? bgSemiTrans : bgSolid}" Offset="${opts.fullWindowBackground ? '0.6' : '1.0'}"/>
                        </LinearGradientBrush>
                    </Rectangle.Fill>
                </Rectangle>

                <Button Name="CloseButtonTop" Content="✕" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="10" Width="30" Height="30" Padding="0,0,0,1" Background="${bgHover}" Foreground="${eColorButton}" BorderThickness="0" FontSize="13" Cursor="Hand" Grid.Row="0"/>
                ${showBrandLogo && logoPlacement === 'top-left' ? brandLogoImageXaml('16,10,0,0', 'Left', 'Top', ' Grid.Row="0" Panel.ZIndex="15"') : ''}
                ${showBrandLogo && logoPlacement === 'banner-bottom-right' ? brandLogoImageXaml('0,0,18,6', 'Right', 'Bottom', ' Grid.Row="0" Panel.ZIndex="15"') : ''}

                <Grid Name="MainContentPanel" Grid.Row="1" Margin="28,12,28,16" Background="Transparent" RenderTransformOrigin="0.5,0.5">
                <Grid.RowDefinitions>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="*"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>

                <Grid Grid.Row="0" VerticalAlignment="Top">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="*"/>
                        <ColumnDefinition Width="Auto"/>
                    </Grid.ColumnDefinitions>
                    <StackPanel Grid.Column="0" Margin="0,0,10,0">
                        <TextBlock Text="${scriptInstallerTitle}" FontSize="17" LineHeight="21" MaxHeight="44" FontWeight="Light" Foreground="${eColorTitle}" TextWrapping="Wrap" TextTrimming="CharacterEllipsis" Margin="0,0,0,3"/>
                        <StackPanel Orientation="Horizontal" Margin="0,0,0,1">
                            <TextBlock Text="${escapeXml(t.scriptAuthor || 'Autor:')} " FontSize="11.5" Foreground="${eColorSecondary}"/>
                            <TextBlock Name="AuthorLink" Text="${eAuthor}" FontSize="11.5" Foreground="${eColorLink}" TextDecorations="Underline" Cursor="Hand"/>
                        </StackPanel>
                        <TextBlock Text="${escapeXml(t.scriptForGameVersion || 'Pre verziu hry:')} ${eGameVersion}" FontSize="11.5" Foreground="${eColorSecondary}" Margin="0,0,0,2"/>
                        <TextBlock Name="WebLink" Text="${escapeXml(t.scriptTranslationPage || 'Stránka prekladu')}" TextDecorations="Underline" Foreground="${eColorLink}" FontSize="11.5" Cursor="Hand"/>
                        <StackPanel Orientation="Horizontal" Margin="0,3,0,0">
                            <TextBlock Name="SupportLink" Text="${eSupportText}" TextDecorations="Underline" Foreground="${eColorLink}" FontSize="11" Margin="${hasChangelog ? '0,0,10,0' : '0'}" Cursor="Hand"/>
                            ${hasChangelog ? `<TextBlock Name="ChangelogLink" Text="${escapeXml(t.scriptShowNews || 'Zobraziť novinky')}" TextDecorations="Underline" Foreground="${eColorLink}" FontSize="11" Cursor="Hand"/>` : ''}
                        </StackPanel>
                    </StackPanel>
                    <StackPanel Grid.Column="1" VerticalAlignment="Top" HorizontalAlignment="Right" MaxWidth="200">
                        <Border Background="${accentHover}" BorderBrush="${eColorAccent}" BorderThickness="1" CornerRadius="4" Padding="8,3" Margin="0,0,0,4" HorizontalAlignment="Right">
                            <TextBlock Text="${eTranVersion}" FontSize="10" Foreground="${eColorBadge}" HorizontalAlignment="Center"/>
                        </Border>
                        <WrapPanel HorizontalAlignment="Right" FlowDirection="RightToLeft" MaxWidth="200">
                            ${orderedPlatforms.includes('steam') ? '<Border FlowDirection="LeftToRight" Background="#1A2B3C" BorderBrush="#2A475E" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="STEAM" FontSize="8" FontWeight="Bold" Foreground="#66C0F4" HorizontalAlignment="Center"/></Border>' : ''}
                            ${orderedPlatforms.includes('xbox') ? '<Border FlowDirection="LeftToRight" Background="#107C10" BorderBrush="#0A5B0A" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="XBOX / PASS" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                            ${orderedPlatforms.includes('ubisoft') ? '<Border FlowDirection="LeftToRight" Background="#0070ff" BorderBrush="#0080ff" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="UBISOFT" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                            ${orderedPlatforms.includes('epic') ? '<Border FlowDirection="LeftToRight" Background="#2a2a2a" BorderBrush="#3f3f3f" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="EPIC" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                            ${orderedPlatforms.includes('gog') ? '<Border FlowDirection="LeftToRight" Background="#5c2f82" BorderBrush="#743b9c" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="GOG" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                            ${orderedPlatforms.includes('ea') ? '<Border FlowDirection="LeftToRight" Background="#ff4747" BorderBrush="#ff6b6b" BorderThickness="1" CornerRadius="4" Padding="5,2" Margin="3,0,0,3"><TextBlock Text="EA" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                            ${opts.useNoobTool ? '<Border FlowDirection="LeftToRight" Background="#4A154B" BorderBrush="#8A258C" BorderThickness="1" CornerRadius="4" Padding="6,2" Margin="3,0,0,3"><TextBlock Text="Text Tool" FontSize="8" FontWeight="Bold" Foreground="#FFFFFF" HorizontalAlignment="Center"/></Border>' : ''}
                        </WrapPanel>
                    </StackPanel>
                </Grid>

                <StackPanel Grid.Row="1" VerticalAlignment="Center" Margin="0,6,0,6">
                    <Grid Margin="0,0,0,4">
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="Auto"/>
                            <ColumnDefinition Width="*"/>
                        </Grid.ColumnDefinitions>
                        <TextBlock Grid.Column="0" Text="${escapeXml(t.scriptGamePath || 'Cesta k hre:')}" FontSize="12" Foreground="${eColorSecondary}"/>
                        <TextBlock Grid.Column="1" Text="(${escapeXml(t.scriptValidation || 'Overenie')}: ${eValidationDisplay})" FontSize="10" Foreground="#4A5A40" Margin="8,2,0,0" FontStyle="Italic" TextTrimming="CharacterEllipsis"/>
                    </Grid>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <TextBox Name="PathTextBox" Grid.Column="0" Height="32" FontSize="12" VerticalContentAlignment="Center" Background="${eColorSurface}" Foreground="${eColorMain}" BorderBrush="${accentHover}" BorderThickness="1" Padding="8,0,8,0"/>
                        <Button Name="BrowseButton" Content="${escapeXml(t.scriptBrowse || 'Prehľadávať...')}" Grid.Column="1" Width="100" Margin="10,0,0,0" Background="${accentHover}" Foreground="${eColorButton}" BorderThickness="0" Cursor="Hand" FontSize="11" Height="32"/>
                    </Grid>
                    <StackPanel Name="DetectedInstallsContainer" Visibility="Collapsed" Margin="0,6,0,0">
                        <TextBlock Name="DetectedInstallsLabel" Text="${escapeXml(opts.language === 'cz' ? 'Nalezené instalace:' : 'Nájdené inštalácie:')}" FontSize="10" Foreground="${eColorSecondary}" Margin="0,0,0,3"/>
                        <ScrollViewer HorizontalScrollBarVisibility="Auto" VerticalScrollBarVisibility="Disabled">
                            <StackPanel Name="DetectedInstallsPanel" Orientation="Horizontal"/>
                        </ScrollViewer>
                    </StackPanel>
                </StackPanel>

                <StackPanel Grid.Row="2" VerticalAlignment="Bottom">
                    <Grid Margin="0,0,0,5">
                        <StackPanel Orientation="Horizontal" HorizontalAlignment="Left">
                            <TextBlock Name="StatusText" Text="${escapeXml(t.scriptReady || 'Pripravený na inštaláciu')}" Foreground="${eColorStatus}" FontSize="10" TextWrapping="NoWrap"/>
                            <TextBlock Name="VerifiedIcon" Text="✔ Verified" Foreground="#4ade80" FontSize="10" Margin="5,0,0,0" Visibility="Collapsed" FontWeight="Bold"/>
                        </StackPanel>
                        <TextBlock Name="ProgressPercent" Text="0%" Foreground="${eColorStatus}" FontSize="10" HorizontalAlignment="Right"/>
                    </Grid>
                    <ProgressBar Name="InstallProgress" Height="10" Minimum="0" Maximum="100" Background="${eColorSurface}" Foreground="${eColorAccent}" BorderThickness="0" Margin="0,0,0,12" IsIndeterminate="False"/>

                    <Grid MinHeight="34">
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="Auto"/>
                            <ColumnDefinition Width="*"/>
                        </Grid.ColumnDefinitions>
                        ${showBrandLogo && logoPlacement === 'bottom-left' ? brandLogoImageXaml('0,0,10,0', 'Left', 'Center', ' Grid.Column="0"') : ''}
                        <StackPanel Grid.Column="1" Orientation="Horizontal" HorizontalAlignment="Right" VerticalAlignment="Center">
                            <Button Name="UninstallButton" Content="${escapeXml(t.scriptUninstall || 'Odinštalovať')}" MinWidth="96" Padding="10,0" Height="32" Margin="0,0,10,0" Background="#993333" Foreground="${eColorButton}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand" Visibility="Collapsed"/>
                            <Button Name="CloseButton" Content="${escapeXml(t.scriptClose || 'Zavrieť')}" MinWidth="96" Padding="10,0" Height="32" Margin="0,0,10,0" Background="${accentHover}" Foreground="${eColorButton}" BorderThickness="0" FontSize="12" Cursor="Hand"/>
                            <Button Name="InstallButton" Content="${escapeXml(t.scriptInstall || 'Inštalovať')}" MinWidth="140" Padding="14,0" Height="32" Background="${eColorAccent}" Foreground="${eColorButtonPrimary}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand"/>
                        </StackPanel>
                    </Grid>
                </StackPanel>
            </Grid>

            <Grid Name="QrOverlay" Visibility="Collapsed" Background="#CC000000" Grid.Row="0" Grid.RowSpan="2" Panel.ZIndex="100">
                <Border Name="QrCardBorder" Background="${eColorSurface}" BorderBrush="${eColorAccent}" BorderThickness="1" CornerRadius="10" Margin="40" Padding="20" HorizontalAlignment="Center" VerticalAlignment="Center" RenderTransformOrigin="0.5,0.5">
                    <Border.Effect>
                        <DropShadowEffect Color="#FF000000" Direction="270" ShadowDepth="12" BlurRadius="32" Opacity="0.68"/>
                    </Border.Effect>
                    <StackPanel>
                        <TextBlock Text="${escapeXml(t.thankYouSupportTitle || t.scriptSupportTitle || 'Podpora prekladu')}" FontSize="16" FontWeight="Bold" Foreground="${eColorTitle}" Margin="0,0,0,5" HorizontalAlignment="Center"/>
                        <TextBlock Text="${escapeXml(t.thankYouSupportDesc || '')}" FontSize="10" Foreground="${eColorSecondary}" Margin="0,0,0,15" HorizontalAlignment="Center" TextWrapping="Wrap" MaxWidth="250"/>
                        ${opts.hasQrCode ? `<Image Name="QrImage" Width="160" Height="160" Stretch="Uniform" Margin="0,0,0,15" HorizontalAlignment="Center" Cursor="Hand" ToolTip="${escapeXml(t.scriptZoom || 'Kliknutím zväčšíte')}"/>` : ''}
                        ${eIban ? `<StackPanel Margin="0,0,0,15">
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="Auto"/>
                                </Grid.ColumnDefinitions>
                                <TextBlock Text="IBAN:" Foreground="${eColorSecondary}" FontSize="10" VerticalAlignment="Center"/>
                                <TextBlock Name="IbanCopiedText" Text="${escapeXml(t.ibanCopied || 'Skopírované')}" Foreground="#4ade80" FontSize="10" VerticalAlignment="Center" Grid.Column="1" Visibility="Collapsed"/>
                            </Grid>
                            <Grid Margin="0,2,0,0">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="32"/>
                                </Grid.ColumnDefinitions>
                                <TextBox Name="IbanTextBox" Text="${eIban}" Background="${eColorBg}" Foreground="${eColorMain}" BorderBrush="${eColorAccent}" BorderThickness="1" Padding="4" IsReadOnly="True" FontSize="11" FontFamily="Consolas, monospace" Grid.Column="0"/>
                                <Button Name="CopyIbanBtn" Content="📋" Background="${eColorSurface}" Foreground="${eColorMain}" BorderBrush="${eColorAccent}" BorderThickness="0,1,1,1" Grid.Column="1" Cursor="Hand" FontSize="12"/>
                            </Grid>
                        </StackPanel>` : ''}
                        <Button Name="CloseQrButton" Content="${escapeXml(t.scriptClose || 'Zavrieť')}" Width="100" Height="30" Background="${eColorAccent}" Foreground="${eColorButtonPrimary}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand" HorizontalAlignment="Center"/>
                    </StackPanel>
                </Border>
            </Grid>

            ${opts.hasQrCode ? `<Grid Name="QrFullscreenOverlay" Visibility="Collapsed" Background="#F2000000" Grid.Row="0" Grid.RowSpan="2" Cursor="Hand" Panel.ZIndex="110">
                <Image Name="QrFullscreenImage" Stretch="Uniform" Margin="40" RenderTransformOrigin="0.5,0.5"/>
            </Grid>` : ''}

            ${hasChangelog ? `<Grid Name="ChangelogOverlay" Visibility="Collapsed" Background="#CC000000" Grid.Row="0" Grid.RowSpan="2" Panel.ZIndex="100">
                <Border Name="ChangelogCardBorder" Background="${eColorSurface}" BorderBrush="${eColorAccent}" BorderThickness="1" CornerRadius="10" Margin="40" Padding="20" MaxWidth="440" MaxHeight="300" HorizontalAlignment="Center" VerticalAlignment="Center" RenderTransformOrigin="0.5,0.5">
                    <Border.Effect>
                        <DropShadowEffect Color="#FF000000" Direction="270" ShadowDepth="12" BlurRadius="32" Opacity="0.68"/>
                    </Border.Effect>
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>
                        <TextBlock Text="${escapeXml(t.scriptNewsTitle || 'Novinky v tejto verzii')}" FontSize="16" FontWeight="Bold" Foreground="${eColorTitle}" Margin="0,0,0,15" Grid.Row="0"/>
                        <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" Margin="0,0,0,15">
                            <TextBlock Text="${eChangelog}" Foreground="${eColorSecondary}" FontSize="12" TextWrapping="Wrap"/>
                        </ScrollViewer>
                        <Button Name="CloseChangelogButton" Content="${escapeXml(t.scriptClose || 'Zavrieť')}" Width="100" Height="30" Background="${eColorAccent}" Foreground="${eColorButtonPrimary}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand" HorizontalAlignment="Right" Grid.Row="2"/>
                    </Grid>
                </Border>
            </Grid>` : ''}

            ${opts.enableThankYouModule ? `<Grid Name="ThankYouOverlay" Visibility="Collapsed" Background="${opts.fullWindowBackground ? bgSemiTrans : bgSolid}" Grid.Row="0" Grid.RowSpan="2" Panel.ZIndex="50">
                <StackPanel Name="ThankYouContent" Margin="30,40,30,30" RenderTransformOrigin="0.5,0.5">
                    <TextBlock Text="${eName}" FontSize="24" FontWeight="Bold" Foreground="${eColorTitle}" Margin="0,0,0,20"/>
                    <ScrollViewer VerticalScrollBarVisibility="Auto" Height="260" Margin="0,0,0,20">
                        <TextBlock Text="${eThankYouText}" Foreground="${eColorSecondary}" FontSize="14" TextWrapping="Wrap"/>
                    </ScrollViewer>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="15"/>
                            <ColumnDefinition Width="*"/>
                        </Grid.ColumnDefinitions>
                        <Button Name="ThankYouCloseBtn" Content="${escapeXml(t.thankYouBtnClose || 'Zavrieť a hrať')}" Grid.Column="0" Height="40" Background="${accentHover}" Foreground="${eColorButton}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand"/>
                        ${opts.hasQrCode || eIban ? `<Button Name="ThankYouSupportBtn" Content="${escapeXml(t.thankYouBtnSupport || 'Podporiť')}" Grid.Column="2" Height="40" Background="${eColorAccent}" Foreground="${eColorButtonPrimary}" BorderThickness="0" FontSize="12" FontWeight="Bold" Cursor="Hand"/>` : ''}
                    </Grid>
                </StackPanel>
            </Grid>` : ''}

            <Canvas Name="ParticleCanvas" Grid.Row="0" Grid.RowSpan="2" Panel.ZIndex="200" IsHitTestVisible="False"/>
            </Grid>
            <Border CornerRadius="12" BorderBrush="#2EFFFFFF" BorderThickness="1" IsHitTestVisible="False" Panel.ZIndex="250" SnapsToDevicePixels="True"/>
        </Grid>
    </Border>
</Window>`;

  const csPlatformEntries = orderedPlatforms
    .map((p) => {
      const rawPath = ((opts.platformPaths[p] || '').trim() || (opts.validationPath || '').trim())
        .replace(/\//g, '\\')
        .replace(/^[\\/]+/, '')
        .trim();
      return `            new PlatformConfig("${p}", "${escapeCSharpString(rawPath)}")`;
    })
    .join(',\n');

  const csAllValPaths = allActiveValidationPaths
    .map((vp) => `"${escapeCSharpString(vp.replace(/\//g, '\\').replace(/^[\\/]+/, '').trim())}"`)
    .join(', ');

  const isCz = opts.language === 'cz';

  return `// ============================================================================
// Native Single-File C# 5.0 WPF Localization Installer
// Clean Managed .NET Framework 4.x Architecture (Zero PowerShell / Zero Temp)
// ============================================================================
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Media;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Microsoft.Win32;
using WinForms = System.Windows.Forms;

namespace AegisNativeInstaller
{
    internal sealed class PlatformConfig
    {
        public string Platform;
        public string SubPath;
        public PlatformConfig(string platform, string subPath)
        {
            Platform = platform;
            SubPath = subPath;
        }
    }

    internal sealed class DetectedInstallation
    {
        public string Platform;
        public string Path;
        public DetectedInstallation(string platform, string path)
        {
            Platform = platform;
            Path = path;
        }
    }

    internal static class ModernFolderPicker
    {
        private const uint FOS_NOCHANGEDIR = 0x00000008u;
        private const uint FOS_PICKFOLDERS = 0x00000020u;
        private const uint FOS_FORCEFILESYSTEM = 0x00000040u;
        private const uint FOS_PATHMUSTEXIST = 0x00000800u;
        private const uint SIGDN_FILESYSPATH = 0x80058000u;
        private const int ERROR_CANCELLED = unchecked((int)0x800704C7);

        [ComImport]
        [Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")]
        private class FileOpenDialogCom
        {
        }

        [ComImport]
        [Guid("42f85136-db7e-439c-85f1-e4075d135fc8")]
        [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IFileDialog
        {
            [PreserveSig] int Show(IntPtr hwndOwner);
            [PreserveSig] int SetFileTypes(uint cFileTypes, IntPtr rgFilterSpec);
            [PreserveSig] int SetFileTypeIndex(uint iFileType);
            [PreserveSig] int GetFileTypeIndex(out uint piFileType);
            [PreserveSig] int Advise(IntPtr pfde, out uint pdwCookie);
            [PreserveSig] int Unadvise(uint dwCookie);
            [PreserveSig] int SetOptions(uint fos);
            [PreserveSig] int GetOptions(out uint pfos);
            [PreserveSig] int SetDefaultFolder(IShellItem psi);
            [PreserveSig] int SetFolder(IShellItem psi);
            [PreserveSig] int GetFolder(out IShellItem ppsi);
            [PreserveSig] int GetCurrentSelection(out IShellItem ppsi);
            [PreserveSig] int SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
            [PreserveSig] int GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
            [PreserveSig] int SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
            [PreserveSig] int SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
            [PreserveSig] int SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
            [PreserveSig] int GetResult(out IShellItem ppsi);
            [PreserveSig] int AddPlace(IShellItem psi, int alignment);
            [PreserveSig] int SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string pszDefaultExtension);
            [PreserveSig] int Close(int hr);
            [PreserveSig] int SetClientGuid(ref Guid guid);
            [PreserveSig] int ClearClientData();
            [PreserveSig] int SetFilter(IntPtr pFilter);
        }

        [ComImport]
        [Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe")]
        [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IShellItem
        {
            [PreserveSig] int BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
            [PreserveSig] int GetParent(out IShellItem ppsi);
            [PreserveSig] int GetDisplayName(uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
            [PreserveSig] int GetAttributes(uint sfgaoMask, out uint psfgaoAttribs);
            [PreserveSig] int Compare(IShellItem psi, uint hint, out int piOrder);
        }

        [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = true)]
        private static extern int SHCreateItemFromParsingName(
            [MarshalAs(UnmanagedType.LPWStr)] string pszPath,
            IntPtr pbc,
            [MarshalAs(UnmanagedType.LPStruct)] Guid riid,
            [MarshalAs(UnmanagedType.Interface)] out IShellItem ppv);

        private static string ResolveNearestExistingDir(string path)
        {
            try
            {
                string cur = (path ?? "").Trim();
                while (!string.IsNullOrEmpty(cur) && !Directory.Exists(cur))
                {
                    string parent = Path.GetDirectoryName(cur);
                    if (string.IsNullOrEmpty(parent) || string.Equals(parent, cur, StringComparison.OrdinalIgnoreCase))
                    {
                        cur = "";
                        break;
                    }
                    cur = parent;
                }
                return cur;
            }
            catch
            {
                return "";
            }
        }

        public static string PickFolder(Window owner, string title, string okButtonLabel, string initialPath)
        {
            string startDir = ResolveNearestExistingDir(initialPath);
            IFileDialog dialog = null;
            IShellItem initialItem = null;
            IShellItem resultItem = null;
            try
            {
                dialog = (IFileDialog)new FileOpenDialogCom();
                uint options;
                dialog.GetOptions(out options);
                options |= FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_NOCHANGEDIR | FOS_PATHMUSTEXIST;
                dialog.SetOptions(options);

                if (!string.IsNullOrEmpty(title))
                {
                    dialog.SetTitle(title);
                }
                if (!string.IsNullOrEmpty(okButtonLabel))
                {
                    dialog.SetOkButtonLabel(okButtonLabel);
                }
                if (!string.IsNullOrEmpty(startDir))
                {
                    Guid shellItemIid = new Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe");
                    int hrItem = SHCreateItemFromParsingName(startDir, IntPtr.Zero, shellItemIid, out initialItem);
                    if (hrItem == 0 && initialItem != null)
                    {
                        dialog.SetFolder(initialItem);
                    }
                }

                IntPtr hwndOwner = owner != null ? new WindowInteropHelper(owner).Handle : IntPtr.Zero;
                int hrShow = dialog.Show(hwndOwner);
                if (hrShow == 0)
                {
                    if (dialog.GetResult(out resultItem) == 0 && resultItem != null)
                    {
                        string selectedPath;
                        if (resultItem.GetDisplayName(SIGDN_FILESYSPATH, out selectedPath) == 0)
                        {
                            return selectedPath;
                        }
                    }
                    return null;
                }
                if (hrShow == ERROR_CANCELLED)
                {
                    return null;
                }
            }
            catch
            {
                // Fallback to classic WinForms dialog only if COM Explorer dialog fails to initialize
                using (WinForms.FolderBrowserDialog dlg = new WinForms.FolderBrowserDialog())
                {
                    dlg.Description = title ?? "";
                    if (!string.IsNullOrEmpty(startDir) && Directory.Exists(startDir))
                        dlg.SelectedPath = startDir;
                    if (dlg.ShowDialog() == WinForms.DialogResult.OK)
                    {
                        return dlg.SelectedPath;
                    }
                }
            }
            finally
            {
                try { if (resultItem != null) Marshal.ReleaseComObject(resultItem); } catch { }
                try { if (initialItem != null) Marshal.ReleaseComObject(initialItem); } catch { }
                try { if (dialog != null) Marshal.ReleaseComObject(dialog); } catch { }
            }
            return null;
        }
    }

    internal static class Program
    {
        private const string ResourcePayloadName = "AegisPayload.zip";
        private static readonly string AccentHex = "${escapeCSharpString(eColorAccent)}";
        private static readonly string ValidationPathPrimary = "${escapeCSharpString((allActiveValidationPaths[0] || opts.validationPath || '').replace(/\//g, '\\').replace(/^[\\/]+/, '').trim())}";
        private static readonly string[] AllValidationPaths = new string[] { ${csAllValPaths} };
        private static readonly PlatformConfig[] PlatformSearchConfigs = new PlatformConfig[]
        {
${csPlatformEntries}
        };
        private static readonly string SteamAppId = "${escapeCSharpString((opts.steamAppId || '').trim())}";
        private static readonly string InstallRelativePath = "${escapeCSharpString((opts.installRelativePath || '').replace(/\//g, '\\').replace(/^[\\/]+/, '').trim())}";
        private static readonly bool UseExtraFile = ${opts.useExtraFile ? 'true' : 'false'};
        private static readonly string ExtraFileName = "${escapeCSharpString((opts.extraFileName || '').trim())}";
        private static readonly string ExtraFileDest = "${escapeCSharpString((opts.extraFileDest || '').trim())}";
        private static readonly bool UsePostTool = ${opts.usePostTool ? 'true' : 'false'};
        private static readonly bool PromptPostTool = ${opts.promptPostTool ? 'true' : 'false'};
        private static readonly string PostToolFolder = "${escapeCSharpString((opts.postToolFolder || '').trim())}";
        private static readonly string PostToolScript = "${escapeCSharpString((opts.postToolScript || '').trim())}";
        private static readonly bool UseNoobTool = ${opts.useNoobTool ? 'true' : 'false'};
        private static readonly string NoobToolExecutable = "${escapeCSharpString((opts.noobToolExecutable || '').replace(/\//g, '\\').replace(/^[\\/]+/, '').trim())}";
        private static readonly string AppTranslationLink = "${escapeCSharpString(opts.translationLink || '')}";
        private static readonly string AppAuthorLink = "${escapeCSharpString(opts.authorLink || '')}";
        private static readonly string IbanValue = "${escapeCSharpString(opts.iban || '')}";

        private static readonly bool FxWindowTransitions = ${activeEffects.windowTransitions ? 'true' : 'false'};
        private static readonly bool FxGlassBlur = ${activeEffects.glassmorphismBlur ? 'true' : 'false'};
        private static readonly bool FxSoundClick = ${activeEffects.soundClickFeedback ? 'true' : 'false'};
        private static readonly bool FxScaleBounce = ${activeEffects.scaleBounceOnHover ? 'true' : 'false'};
        private static readonly bool FxPressedDepth = ${activeEffects.pressedDepthOffset ? 'true' : 'false'};
        private static readonly bool FxNeonGlow = ${activeEffects.neonPulseBorder ? 'true' : 'false'};
        private static readonly bool FxShakeError = ${activeEffects.shakeErrorAnimation ? 'true' : 'false'};
        private static readonly bool FxParticleBurst = ${activeEffects.successParticleBurst ? 'true' : 'false'};

        private static readonly string MsgReady = "${escapeCSharpString(t.scriptReady || 'Pripravený na inštaláciu')}";
        private static readonly string MsgInstall = "${escapeCSharpString(t.scriptInstall || 'Inštalovať')}";
        private static readonly string MsgUpdate = "${escapeCSharpString(t.scriptUpdate || 'Aktualizovať')}";
        private static readonly string MsgInstalling = "${escapeCSharpString(t.scriptInstalling || 'Inštalujem...')}";
        private static readonly string MsgDone = "${escapeCSharpString(t.scriptDone || 'HOTOVO')}";
        private static readonly string MsgInstalled = "${escapeCSharpString(t.scriptInstalled || 'Nainštalované')}";
        private static readonly string MsgUninstalling = "${escapeCSharpString(t.scriptUninstalling || 'Odinštalujem...')}";
        private static readonly string MsgUninstalled = "${escapeCSharpString(t.scriptUninstalled || 'Odinštalované')}";
        private static readonly string MsgSelectFolder = "${escapeCSharpString(t.scriptSelectFolder || 'Vyberte zložku s hrou:')}";
        private static readonly string MsgNoPath = "${escapeCSharpString(isCz ? 'Nejprve vyberte platnou složku se hrou!' : 'Najprv vyberte platnú zložku s hrou!')}";
        private static readonly string MsgInvalidPathTitle = "${escapeCSharpString(isCz ? 'Upozornění' : 'Upozornenie')}";
        private static readonly string MsgRunningGame = "${escapeCSharpString(isCz ? 'Zjistili jsme, že hra je momentálně spuštěná ({0}).\n\nAby se předešlo chybě uzamčených souborů, je potřeba hru před instalací ukončit.\n\nChcete hru nyní automaticky ukončit a pokračovat?' : 'Zistili sme, že hra je momentálne spustená ({0}).\n\nAby sa predišlo chybe uzamknutých súborov, je potrebné hru pred inštaláciou ukončiť.\n\nChcete hru teraz automaticky ukončiť a pokračovať?')}";
        private static readonly string MsgRunningGameTitle = "${escapeCSharpString(isCz ? 'Hra je spuštěná' : 'Hra je spustená')}";
        private static readonly string MsgAdminNeeded = "${escapeCSharpString(isCz ? 'Chybí oprávnění pro zápis do vybrané složky (např. Program Files).\n\nKlikněte na instalátor pravým tlačítkem myši a zvolte "Spustit jako správce".' : 'Chýbajú oprávnenia na zápis do vybranej zložky (napr. Program Files).\n\nKliknite na inštalátor pravým tlačidlom myši a zvoľte "Spustiť ako správca".')}";
        private static readonly string MsgConfirmUninstall = "${escapeCSharpString(isCz ? 'Opravdu chcete odinstalovat překlad a obnovit původní soubory ze zálohy?' : 'Naozaj chcete odinštalovať preklad a obnoviť pôvodné súbory zo zálohy?')}";
        private static readonly string MsgPostToolPrompt = "${escapeCSharpString(isCz ? 'Překlad byl nakopírován. Chcete nyní spustit pomocný nástroj ({0})?' : 'Preklad bol nakopírovaný. Chcete teraz spustiť pomocný nástroj ({0})?')}";

        private static Window _window;
        private static Border _mainWindowBorder;
        private static FrameworkElement _mainContentPanel;
        private static TextBox _pathTextBox;
        private static Button _browseButton;
        private static Button _installButton;
        private static Button _uninstallButton;
        private static Button _closeButton;
        private static Button _closeButtonTop;
        private static Button _closeQrButton;
        private static Button _closeChangelogButton;
        private static Button _thankYouCloseBtn;
        private static Button _thankYouSupportBtn;
        private static Button _copyIbanBtn;
        private static TextBlock _statusText;
        private static TextBlock _verifiedIcon;
        private static TextBlock _progressPercent;
        private static ProgressBar _installProgress;
        private static Canvas _particleCanvas;
        private static UIElement _qrOverlay;
        private static FrameworkElement _qrCardBorder;
        private static UIElement _qrFullscreenOverlay;
        private static FrameworkElement _qrFullscreenImage;
        private static UIElement _changelogOverlay;
        private static FrameworkElement _changelogCardBorder;
        private static UIElement _thankYouOverlay;
        private static FrameworkElement _thankYouContent;
        private static StackPanel _detectedInstallsContainer;
        private static TextBlock _detectedInstallsLabel;
        private static StackPanel _detectedInstallsPanel;
        private static readonly List<Border> _detectedChipBorders = new List<Border>();
        private static readonly List<DetectedInstallation> _detectedInstallations = new List<DetectedInstallation>();
        private static readonly Dictionary<UIElement, DispatcherTimer> _overlayHideTimers = new Dictionary<UIElement, DispatcherTimer>();
        private static readonly List<UIElement> _activeOverlays = new List<UIElement>();
        private static MemoryStream _clickSoundStream;
        private static SoundPlayer _soundPlayer;
        private static bool _isInstalledDone = false;
        private static bool _isBusy = false;
        private static bool _isClosing = false;
        private static readonly string MsgDetectedInstalls = "${escapeCSharpString(isCz ? 'Nalezené instalace ({0}):' : 'Nájdené inštalácie ({0}):')}";
        private static readonly string SurfaceHex = "${escapeCSharpString(eColorSurface)}";
        private static readonly string MainTextHex = "${escapeCSharpString(eColorMain)}";

        private static readonly string WindowXaml = @"${escapeCSharpVerbatim(xamlMarkup)}";

        [STAThread]
        public static void Main()
        {
            try
            {
                Application app = new Application();
                _window = (Window)XamlReader.Parse(WindowXaml);
                BindUiControls();
                LoadEmbeddedMediaFromMemory();
                WireEventsAndEffects();
                AutoDetectGamePath();
                app.Run(_window);
            }
            catch (Exception ex)
            {
                WinForms.MessageBox.Show(
                    "Nastala neočakávaná chyba pri štarte inštalátora:\\n" + ex.Message,
                    "Aegis Installer",
                    WinForms.MessageBoxButtons.OK,
                    WinForms.MessageBoxIcon.Error
                );
            }
        }

        private static void BindUiControls()
        {
            _mainWindowBorder = _window.FindName("MainWindowBorder") as Border;
            _mainContentPanel = _window.FindName("MainContentPanel") as FrameworkElement;
            _pathTextBox = _window.FindName("PathTextBox") as TextBox;
            _browseButton = _window.FindName("BrowseButton") as Button;
            _installButton = _window.FindName("InstallButton") as Button;
            _uninstallButton = _window.FindName("UninstallButton") as Button;
            _closeButton = _window.FindName("CloseButton") as Button;
            _closeButtonTop = _window.FindName("CloseButtonTop") as Button;
            _closeQrButton = _window.FindName("CloseQrButton") as Button;
            _closeChangelogButton = _window.FindName("CloseChangelogButton") as Button;
            _thankYouCloseBtn = _window.FindName("ThankYouCloseBtn") as Button;
            _thankYouSupportBtn = _window.FindName("ThankYouSupportBtn") as Button;
            _copyIbanBtn = _window.FindName("CopyIbanBtn") as Button;
            _statusText = _window.FindName("StatusText") as TextBlock;
            _verifiedIcon = _window.FindName("VerifiedIcon") as TextBlock;
            _progressPercent = _window.FindName("ProgressPercent") as TextBlock;
            _installProgress = _window.FindName("InstallProgress") as ProgressBar;
            _particleCanvas = _window.FindName("ParticleCanvas") as Canvas;
            _qrOverlay = _window.FindName("QrOverlay") as UIElement;
            _qrCardBorder = _window.FindName("QrCardBorder") as FrameworkElement;
            _qrFullscreenOverlay = _window.FindName("QrFullscreenOverlay") as UIElement;
            _qrFullscreenImage = _window.FindName("QrFullscreenImage") as FrameworkElement;
            _changelogOverlay = _window.FindName("ChangelogOverlay") as UIElement;
            _changelogCardBorder = _window.FindName("ChangelogCardBorder") as FrameworkElement;
            _thankYouOverlay = _window.FindName("ThankYouOverlay") as UIElement;
            _thankYouContent = _window.FindName("ThankYouContent") as FrameworkElement;
            _detectedInstallsContainer = _window.FindName("DetectedInstallsContainer") as StackPanel;
            _detectedInstallsLabel = _window.FindName("DetectedInstallsLabel") as TextBlock;
            _detectedInstallsPanel = _window.FindName("DetectedInstallsPanel") as StackPanel;
        }

        private static byte[] ReadEntryFromEmbeddedZip(string expectedEntryName)
        {
            try
            {
                Stream resStream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourcePayloadName);
                if (resStream == null) return null;
                using (resStream)
                using (ZipArchive archive = new ZipArchive(resStream, ZipArchiveMode.Read))
                {
                    foreach (ZipArchiveEntry entry in archive.Entries)
                    {
                        string normalized = entry.FullName.Replace('\\\\', '/').TrimStart('/');
                        if (string.Equals(normalized, expectedEntryName, StringComparison.OrdinalIgnoreCase))
                        {
                            using (Stream es = entry.Open())
                            using (MemoryStream ms = new MemoryStream())
                            {
                                es.CopyTo(ms);
                                return ms.ToArray();
                            }
                        }
                    }
                }
            }
            catch { }
            return null;
        }

        private static BitmapImage LoadBitmapFromBytes(byte[] data)
        {
            if (data == null || data.Length == 0) return null;
            try
            {
                using (MemoryStream ms = new MemoryStream(data))
                {
                    BitmapImage bmp = new BitmapImage();
                    bmp.BeginInit();
                    bmp.CacheOption = BitmapCacheOption.OnLoad;
                    bmp.StreamSource = ms;
                    bmp.EndInit();
                    bmp.Freeze();
                    return bmp;
                }
            }
            catch { return null; }
        }

        private static void LoadEmbeddedMediaFromMemory()
        {
            Image bannerImg = _window.FindName("BannerImage") as Image;
            if (bannerImg != null)
            {
                BitmapImage bmp = LoadBitmapFromBytes(ReadEntryFromEmbeddedZip("banner.jpg"));
                if (bmp != null) bannerImg.Source = bmp;
            }

            Image brandLogoImg = _window.FindName("BrandLogoImage") as Image;
            if (brandLogoImg != null)
            {
                BitmapImage logoBmp = LoadBitmapFromBytes(ReadEntryFromEmbeddedZip("logo.png"));
                if (logoBmp != null)
                {
                    brandLogoImg.Source = logoBmp;
                    brandLogoImg.Visibility = Visibility.Visible;
                }
                else
                {
                    brandLogoImg.Visibility = Visibility.Collapsed;
                }
            }

            byte[] qrBytes = ReadEntryFromEmbeddedZip("qrcode.jpg");
            if (qrBytes != null)
            {
                BitmapImage qrBmp = LoadBitmapFromBytes(qrBytes);
                if (qrBmp != null)
                {
                    Image qrImg = _window.FindName("QrImage") as Image;
                    if (qrImg != null) qrImg.Source = qrBmp;
                    Image qrFullImg = _window.FindName("QrFullscreenImage") as Image;
                    if (qrFullImg != null) qrFullImg.Source = qrBmp;
                }
            }

            if (FxSoundClick)
            {
                byte[] wavBytes = ReadEntryFromEmbeddedZip("audio/click.wav");
                if (wavBytes != null && wavBytes.Length > 44)
                {
                    try
                    {
                        _clickSoundStream = new MemoryStream(wavBytes);
                        _soundPlayer = new SoundPlayer(_clickSoundStream);
                        _soundPlayer.Load();
                    }
                    catch { }
                }
            }
        }

        private static void PlayClickSound()
        {
            if (_soundPlayer != null)
            {
                try { _soundPlayer.Play(); } catch { }
            }
        }

        private static void EnsureTransformGroup(UIElement el, out ScaleTransform st, out TranslateTransform tt)
        {
            st = null;
            tt = null;
            if (el == null) return;
            el.RenderTransformOrigin = new Point(0.5, 0.5);
            TransformGroup existing = el.RenderTransform as TransformGroup;
            if (existing != null && existing.Children.Count >= 2)
            {
                st = existing.Children[0] as ScaleTransform;
                tt = existing.Children[1] as TranslateTransform;
                if (st != null && tt != null) return;
            }
            TransformGroup tg = new TransformGroup();
            st = new ScaleTransform(1.0, 1.0);
            tt = new TranslateTransform(0.0, 0.0);
            tg.Children.Add(st);
            tg.Children.Add(tt);
            el.RenderTransform = tg;
        }

        private static void AttachRoundedClip(FrameworkElement element, double radius)
        {
            if (element == null) return;
            Action updateClip = delegate
            {
                try
                {
                    double w = element.ActualWidth;
                    double h = element.ActualHeight;
                    if (w > 0 && h > 0)
                    {
                        RectangleGeometry geo = new RectangleGeometry(new Rect(0, 0, w, h), radius, radius);
                        geo.Freeze();
                        element.Clip = geo;
                    }
                }
                catch { }
            };
            element.SizeChanged += delegate { updateClip(); };
            element.Loaded += delegate { updateClip(); };
            updateClip();
        }

        private static void AttachButtonRoundedClip(Button btn, double radius)
        {
            if (btn == null) return;
            bool hooked = false;
            Action hookFx = delegate
            {
                if (hooked) return;
                try
                {
                    btn.ApplyTemplate();
                    if (btn.Template != null)
                    {
                        FrameworkElement fxHost = btn.Template.FindName("BtnFxHost", btn) as FrameworkElement;
                        if (fxHost != null)
                        {
                            hooked = true;
                            AttachRoundedClip(fxHost, radius);
                        }
                    }
                }
                catch { }
            };
            btn.Loaded += delegate { hookFx(); };
            hookFx();
        }

        private static void AttachProgressBarRoundedClips(ProgressBar pb)
        {
            if (pb == null) return;
            bool hooked = false;
            Action hookParts = delegate
            {
                if (hooked) return;
                try
                {
                    pb.ApplyTemplate();
                    if (pb.Template != null)
                    {
                        FrameworkElement trackFx = pb.Template.FindName("PART_TrackFx", pb) as FrameworkElement;
                        FrameworkElement indFx = pb.Template.FindName("PART_IndicatorFx", pb) as FrameworkElement;
                        if (trackFx != null || indFx != null)
                        {
                            hooked = true;
                            if (trackFx != null) AttachRoundedClip(trackFx, 4.5);
                            if (indFx != null) AttachRoundedClip(indFx, 4.0);
                        }
                    }
                }
                catch { }
            };
            pb.Loaded += delegate { hookParts(); };
            hookParts();
        }

        private static void ApplyButtonShadowElevation(
            Button btn,
            Color shadowColor,
            double restDepth,
            double restBlur,
            double restOpacity,
            double hoverDepth,
            double hoverBlur,
            double hoverOpacity,
            bool enableBreathingPulse)
        {
            if (btn == null) return;
            try
            {
                DropShadowEffect shadow = new DropShadowEffect();
                shadow.Color = shadowColor;
                shadow.Direction = 270;
                shadow.ShadowDepth = restDepth;
                shadow.BlurRadius = restBlur;
                shadow.Opacity = restOpacity;
                shadow.RenderingBias = RenderingBias.Quality;

                bool attachedToBorder = false;
                Action attachShadowTarget = delegate
                {
                    if (attachedToBorder) return;
                    try
                    {
                        btn.ApplyTemplate();
                        UIElement shadowTarget = btn.Template != null ? btn.Template.FindName("border", btn) as UIElement : null;
                        if (shadowTarget != null)
                        {
                            if (btn.Effect == shadow) btn.Effect = null;
                            shadowTarget.Effect = shadow;
                            attachedToBorder = true;
                        }
                        else if (btn.Effect == null)
                        {
                            btn.Effect = shadow;
                        }
                    }
                    catch { }
                };
                btn.Loaded += delegate { attachShadowTarget(); };
                attachShadowTarget();

                Action startBreathing = delegate
                {
                    if (!enableBreathingPulse) return;
                    try
                    {
                        SineEase sine = new SineEase();
                        sine.EasingMode = EasingMode.EaseInOut;

                        DoubleAnimation blurPulse = new DoubleAnimation(restBlur, restBlur + 12.0, new Duration(TimeSpan.FromMilliseconds(1650)));
                        blurPulse.AutoReverse = true;
                        blurPulse.RepeatBehavior = RepeatBehavior.Forever;
                        blurPulse.EasingFunction = sine;

                        DoubleAnimation opPulse = new DoubleAnimation(restOpacity, Math.Min(0.92, restOpacity + 0.42), new Duration(TimeSpan.FromMilliseconds(1650)));
                        opPulse.AutoReverse = true;
                        opPulse.RepeatBehavior = RepeatBehavior.Forever;
                        opPulse.EasingFunction = sine;

                        CubicEase easeOut = new CubicEase();
                        easeOut.EasingMode = EasingMode.EaseOut;
                        DoubleAnimation depthBack = new DoubleAnimation(restDepth, new Duration(TimeSpan.FromMilliseconds(200)));
                        depthBack.EasingFunction = easeOut;

                        shadow.BeginAnimation(DropShadowEffect.ShadowDepthProperty, depthBack);
                        shadow.BeginAnimation(DropShadowEffect.BlurRadiusProperty, blurPulse);
                        shadow.BeginAnimation(DropShadowEffect.OpacityProperty, opPulse);
                    }
                    catch { }
                };

                if (enableBreathingPulse)
                {
                    startBreathing();
                }

                btn.MouseEnter += delegate(object s, MouseEventArgs e)
                {
                    try
                    {
                        CubicEase ease = new CubicEase();
                        ease.EasingMode = EasingMode.EaseOut;
                        Duration d = new Duration(TimeSpan.FromMilliseconds(175));

                        DoubleAnimation da = new DoubleAnimation(hoverDepth, d);
                        da.EasingFunction = ease;
                        DoubleAnimation ba = new DoubleAnimation(hoverBlur, d);
                        ba.EasingFunction = ease;
                        DoubleAnimation oa = new DoubleAnimation(hoverOpacity, d);
                        oa.EasingFunction = ease;

                        shadow.BeginAnimation(DropShadowEffect.ShadowDepthProperty, da);
                        shadow.BeginAnimation(DropShadowEffect.BlurRadiusProperty, ba);
                        shadow.BeginAnimation(DropShadowEffect.OpacityProperty, oa);
                    }
                    catch { }
                };

                btn.MouseLeave += delegate(object s, MouseEventArgs e)
                {
                    try
                    {
                        if (enableBreathingPulse)
                        {
                            startBreathing();
                            return;
                        }
                        CubicEase ease = new CubicEase();
                        ease.EasingMode = EasingMode.EaseOut;
                        Duration d = new Duration(TimeSpan.FromMilliseconds(210));

                        DoubleAnimation da = new DoubleAnimation(restDepth, d);
                        da.EasingFunction = ease;
                        DoubleAnimation ba = new DoubleAnimation(restBlur, d);
                        ba.EasingFunction = ease;
                        DoubleAnimation oa = new DoubleAnimation(restOpacity, d);
                        oa.EasingFunction = ease;

                        shadow.BeginAnimation(DropShadowEffect.ShadowDepthProperty, da);
                        shadow.BeginAnimation(DropShadowEffect.BlurRadiusProperty, ba);
                        shadow.BeginAnimation(DropShadowEffect.OpacityProperty, oa);
                    }
                    catch { }
                };

                btn.PreviewMouseDown += delegate(object s, MouseButtonEventArgs e)
                {
                    try
                    {
                        Duration d = new Duration(TimeSpan.FromMilliseconds(65));
                        shadow.BeginAnimation(DropShadowEffect.ShadowDepthProperty, new DoubleAnimation(1.0, d));
                        shadow.BeginAnimation(DropShadowEffect.BlurRadiusProperty, new DoubleAnimation(Math.Max(4.0, restBlur * 0.5), d));
                        shadow.BeginAnimation(DropShadowEffect.OpacityProperty, new DoubleAnimation(Math.Max(0.24, restOpacity * 0.72), d));
                    }
                    catch { }
                };

                btn.PreviewMouseUp += delegate(object s, MouseButtonEventArgs e)
                {
                    try
                    {
                        if (!btn.IsMouseOver && enableBreathingPulse)
                        {
                            startBreathing();
                            return;
                        }
                        CubicEase ease = new CubicEase();
                        ease.EasingMode = EasingMode.EaseOut;
                        Duration d = new Duration(TimeSpan.FromMilliseconds(130));
                        double td = btn.IsMouseOver ? hoverDepth : restDepth;
                        double tb = btn.IsMouseOver ? hoverBlur : restBlur;
                        double to = btn.IsMouseOver ? hoverOpacity : restOpacity;

                        DoubleAnimation da = new DoubleAnimation(td, d);
                        da.EasingFunction = ease;
                        DoubleAnimation ba = new DoubleAnimation(tb, d);
                        ba.EasingFunction = ease;
                        DoubleAnimation oa = new DoubleAnimation(to, d);
                        oa.EasingFunction = ease;

                        shadow.BeginAnimation(DropShadowEffect.ShadowDepthProperty, da);
                        shadow.BeginAnimation(DropShadowEffect.BlurRadiusProperty, ba);
                        shadow.BeginAnimation(DropShadowEffect.OpacityProperty, oa);
                    }
                    catch { }
                };
            }
            catch { }
        }

        private static void WireEventsAndEffects()
        {
            _window.MouseLeftButtonDown += delegate(object s, MouseButtonEventArgs e)
            {
                try
                {
                    if (e.LeftButton == MouseButtonState.Pressed)
                        _window.DragMove();
                }
                catch { }
            };

            _window.PreviewKeyDown += delegate(object s, KeyEventArgs e)
            {
                if (e.Key == Key.Escape && _activeOverlays.Count > 0)
                {
                    UIElement top = _activeOverlays[_activeOverlays.Count - 1];
                    HideOverlay(top);
                    e.Handled = true;
                }
            };

            if (FxWindowTransitions)
            {
                if (_mainWindowBorder != null)
                {
                    _window.Loaded += delegate(object s, RoutedEventArgs e)
                    {
                        try
                        {
                            _mainWindowBorder.Opacity = 0.0;
                            ScaleTransform ws;
                            TranslateTransform wt;
                            EnsureTransformGroup(_mainWindowBorder, out ws, out wt);
                            ws.ScaleX = 0.968;
                            ws.ScaleY = 0.968;
                            wt.Y = 16.0;

                            QuarticEase ease = new QuarticEase();
                            ease.EasingMode = EasingMode.EaseOut;
                            Duration dur = new Duration(TimeSpan.FromMilliseconds(340));

                            DoubleAnimation fadeA = new DoubleAnimation(0.0, 1.0, dur);
                            fadeA.EasingFunction = ease;
                            DoubleAnimation slideA = new DoubleAnimation(16.0, 0.0, dur);
                            slideA.EasingFunction = ease;
                            DoubleAnimation scaleA = new DoubleAnimation(0.968, 1.0, dur);
                            scaleA.EasingFunction = ease;

                            _mainWindowBorder.BeginAnimation(UIElement.OpacityProperty, fadeA);
                            wt.BeginAnimation(TranslateTransform.YProperty, slideA);
                            ws.BeginAnimation(ScaleTransform.ScaleXProperty, scaleA);
                            ws.BeginAnimation(ScaleTransform.ScaleYProperty, scaleA);

                            if (_mainContentPanel != null)
                            {
                                ScaleTransform cs;
                                TranslateTransform ct;
                                EnsureTransformGroup(_mainContentPanel, out cs, out ct);
                                _mainContentPanel.Opacity = 0.0;
                                ct.Y = 12.0;

                                Duration contentDur = new Duration(TimeSpan.FromMilliseconds(320));
                                DoubleAnimation cFade = new DoubleAnimation(0.0, 1.0, contentDur);
                                cFade.BeginTime = TimeSpan.FromMilliseconds(75);
                                cFade.EasingFunction = ease;
                                DoubleAnimation cSlide = new DoubleAnimation(12.0, 0.0, contentDur);
                                cSlide.BeginTime = TimeSpan.FromMilliseconds(75);
                                cSlide.EasingFunction = ease;

                                _mainContentPanel.BeginAnimation(UIElement.OpacityProperty, cFade);
                                ct.BeginAnimation(TranslateTransform.YProperty, cSlide);
                            }
                        }
                        catch
                        {
                            _mainWindowBorder.Opacity = 1.0;
                            if (_mainContentPanel != null) _mainContentPanel.Opacity = 1.0;
                        }
                    };
                }
            }

            Button[] interactiveButtons = new Button[]
            {
                _installButton, _browseButton, _uninstallButton, _closeButton,
                _closeQrButton, _closeChangelogButton, _thankYouCloseBtn, _thankYouSupportBtn
            };
            if (FxScaleBounce || FxPressedDepth)
            {
                for (int i = 0; i < interactiveButtons.Length; i++)
                {
                    Button btn = interactiveButtons[i];
                    if (btn == null) continue;
                    ScaleTransform st;
                    TranslateTransform tt;
                    EnsureTransformGroup(btn, out st, out tt);

                    if (FxScaleBounce)
                    {
                        btn.MouseEnter += delegate(object s, MouseEventArgs e)
                        {
                            try
                            {
                                CubicEase ease = new CubicEase();
                                ease.EasingMode = EasingMode.EaseOut;
                                Duration d = new Duration(TimeSpan.FromMilliseconds(160));
                                DoubleAnimation sa = new DoubleAnimation(1.028, d);
                                sa.EasingFunction = ease;
                                DoubleAnimation ya = new DoubleAnimation(-1.8, d);
                                ya.EasingFunction = ease;
                                st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                                st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                                tt.BeginAnimation(TranslateTransform.YProperty, ya);
                            }
                            catch { }
                        };
                        btn.MouseLeave += delegate(object s, MouseEventArgs e)
                        {
                            try
                            {
                                CubicEase ease = new CubicEase();
                                ease.EasingMode = EasingMode.EaseOut;
                                Duration d = new Duration(TimeSpan.FromMilliseconds(170));
                                DoubleAnimation sa = new DoubleAnimation(1.0, d);
                                sa.EasingFunction = ease;
                                DoubleAnimation ya = new DoubleAnimation(0.0, d);
                                ya.EasingFunction = ease;
                                st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                                st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                                tt.BeginAnimation(TranslateTransform.YProperty, ya);
                            }
                            catch { }
                        };
                    }

                    if (FxPressedDepth)
                    {
                        btn.PreviewMouseDown += delegate(object s, MouseButtonEventArgs e)
                        {
                            try
                            {
                                Duration d = new Duration(TimeSpan.FromMilliseconds(60));
                                st.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(0.982, d));
                                st.BeginAnimation(ScaleTransform.ScaleYProperty, new DoubleAnimation(0.982, d));
                                tt.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(1.5, d));
                            }
                            catch { }
                        };
                        btn.PreviewMouseUp += delegate(object s, MouseButtonEventArgs e)
                        {
                            try
                            {
                                CubicEase ease = new CubicEase();
                                ease.EasingMode = EasingMode.EaseOut;
                                Duration d = new Duration(TimeSpan.FromMilliseconds(115));
                                double targetScale = (btn.IsMouseOver && FxScaleBounce) ? 1.028 : 1.0;
                                double targetY = (btn.IsMouseOver && FxScaleBounce) ? -1.8 : 0.0;
                                DoubleAnimation sa = new DoubleAnimation(targetScale, d);
                                sa.EasingFunction = ease;
                                DoubleAnimation ya = new DoubleAnimation(targetY, d);
                                ya.EasingFunction = ease;
                                st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                                st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                                tt.BeginAnimation(TranslateTransform.YProperty, ya);
                            }
                            catch { }
                        };
                    }
                }
            }

            // True hardware vector rounded clipping for all buttons & progress bar (prevents rectangular corner bleed)
            Button[] allStyledButtons = new Button[]
            {
                _installButton, _browseButton, _closeButton, _closeButtonTop, _uninstallButton,
                _closeQrButton, _closeChangelogButton, _thankYouCloseBtn, _thankYouSupportBtn, _copyIbanBtn
            };
            for (int i = 0; i < allStyledButtons.Length; i++)
            {
                AttachButtonRoundedClip(allStyledButtons[i], 6.0);
            }
            AttachProgressBarRoundedClips(_installProgress);

            // Layered animated DropShadowEffect elevation across all button tiers (attached to rounded border so text stays ClearType-sharp)
            Color accentColor = Colors.DodgerBlue;
            try { accentColor = (Color)ColorConverter.ConvertFromString(AccentHex); } catch { }
            Color ambientDark = Color.FromRgb(0, 0, 0);
            Color crimsonGlow = Color.FromRgb(190, 38, 38);

            ApplyButtonShadowElevation(_installButton, accentColor, 2.5, 11.0, 0.48, 5.5, 26.0, 0.94, FxNeonGlow);
            ApplyButtonShadowElevation(_closeQrButton, accentColor, 2.5, 11.0, 0.44, 5.0, 20.0, 0.78, false);
            ApplyButtonShadowElevation(_closeChangelogButton, accentColor, 2.5, 11.0, 0.44, 5.0, 20.0, 0.78, false);
            ApplyButtonShadowElevation(_thankYouSupportBtn, accentColor, 3.0, 12.0, 0.48, 5.5, 22.0, 0.84, FxNeonGlow);
            ApplyButtonShadowElevation(_uninstallButton, crimsonGlow, 2.0, 10.0, 0.40, 5.0, 18.0, 0.72, false);
            ApplyButtonShadowElevation(_browseButton, ambientDark, 2.0, 8.0, 0.36, 4.5, 15.0, 0.62, false);
            ApplyButtonShadowElevation(_closeButton, ambientDark, 2.0, 8.0, 0.36, 4.5, 15.0, 0.62, false);
            ApplyButtonShadowElevation(_thankYouCloseBtn, ambientDark, 2.0, 9.0, 0.38, 5.0, 16.0, 0.65, false);
            ApplyButtonShadowElevation(_closeButtonTop, ambientDark, 1.5, 6.0, 0.28, 3.5, 12.0, 0.52, false);
            ApplyButtonShadowElevation(_copyIbanBtn, ambientDark, 1.5, 6.0, 0.28, 3.0, 11.0, 0.50, false);

            if (FxSoundClick)
            {
                Button[] soundButtons = new Button[]
                {
                    _installButton, _browseButton, _closeButton, _closeButtonTop, _uninstallButton,
                    _closeQrButton, _closeChangelogButton, _thankYouCloseBtn, _thankYouSupportBtn, _copyIbanBtn
                };
                for (int i = 0; i < soundButtons.Length; i++)
                {
                    if (soundButtons[i] != null)
                    {
                        soundButtons[i].PreviewMouseDown += delegate(object s, MouseButtonEventArgs e) { PlayClickSound(); };
                    }
                }
            }

            if (_closeButtonTop != null) _closeButtonTop.Click += delegate { if (!_isBusy) CloseWindowSmoothly(); };
            if (_closeButton != null) _closeButton.Click += delegate { if (!_isBusy) CloseWindowSmoothly(); };

            TextBlock webLink = _window.FindName("WebLink") as TextBlock;
            if (webLink != null && !string.IsNullOrWhiteSpace(AppTranslationLink))
            {
                webLink.MouseLeftButtonDown += delegate { OpenUrlSafe(AppTranslationLink); };
            }

            TextBlock authorLink = _window.FindName("AuthorLink") as TextBlock;
            if (authorLink != null && !string.IsNullOrWhiteSpace(AppAuthorLink))
            {
                authorLink.MouseLeftButtonDown += delegate { OpenUrlSafe(AppAuthorLink); };
            }

            Image brandLogo = _window.FindName("BrandLogoImage") as Image;
            if (brandLogo != null)
            {
                double baseLogoOpacity = brandLogo.Opacity;
                ScaleTransform logoSt;
                TranslateTransform logoTt;
                EnsureTransformGroup(brandLogo, out logoSt, out logoTt);
                brandLogo.MouseEnter += delegate
                {
                    try
                    {
                        CubicEase ease = new CubicEase();
                        ease.EasingMode = EasingMode.EaseOut;
                        Duration d = new Duration(TimeSpan.FromMilliseconds(160));
                        DoubleAnimation sa = new DoubleAnimation(1.05, d);
                        sa.EasingFunction = ease;
                        DoubleAnimation oa = new DoubleAnimation(1.0, d);
                        oa.EasingFunction = ease;
                        logoSt.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                        logoSt.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        brandLogo.BeginAnimation(UIElement.OpacityProperty, oa);
                    }
                    catch { }
                };
                brandLogo.MouseLeave += delegate
                {
                    try
                    {
                        CubicEase ease = new CubicEase();
                        ease.EasingMode = EasingMode.EaseOut;
                        Duration d = new Duration(TimeSpan.FromMilliseconds(180));
                        DoubleAnimation sa = new DoubleAnimation(1.0, d);
                        sa.EasingFunction = ease;
                        DoubleAnimation oa = new DoubleAnimation(baseLogoOpacity, d);
                        oa.EasingFunction = ease;
                        logoSt.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                        logoSt.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        brandLogo.BeginAnimation(UIElement.OpacityProperty, oa);
                    }
                    catch { }
                };
                brandLogo.MouseLeftButtonDown += delegate(object s, MouseButtonEventArgs e)
                {
                    e.Handled = true;
                    if (!string.IsNullOrWhiteSpace(AppAuthorLink))
                        OpenUrlSafe(AppAuthorLink);
                };
            }

            TextBlock supportLink = _window.FindName("SupportLink") as TextBlock;
            if (supportLink != null && _qrOverlay != null)
            {
                supportLink.MouseLeftButtonDown += delegate { ShowOverlay(_qrOverlay); };
            }

            if (_closeQrButton != null && _qrOverlay != null)
            {
                _closeQrButton.Click += delegate { HideOverlay(_qrOverlay); };
            }

            if (_qrOverlay != null)
            {
                _qrOverlay.MouseLeftButtonDown += delegate(object s, MouseButtonEventArgs e)
                {
                    if (e.OriginalSource == _qrOverlay)
                    {
                        e.Handled = true;
                        HideOverlay(_qrOverlay);
                    }
                };
            }

            Image qrImage = _window.FindName("QrImage") as Image;
            if (qrImage != null && _qrFullscreenOverlay != null)
            {
                qrImage.MouseLeftButtonUp += delegate { ShowOverlay(_qrFullscreenOverlay); };
                _qrFullscreenOverlay.MouseLeftButtonUp += delegate { HideOverlay(_qrFullscreenOverlay); };
            }

            TextBlock ibanCopiedText = _window.FindName("IbanCopiedText") as TextBlock;
            if (_copyIbanBtn != null && !string.IsNullOrWhiteSpace(IbanValue))
            {
                _copyIbanBtn.Click += delegate
                {
                    try
                    {
                        Clipboard.SetText(IbanValue);
                        if (ibanCopiedText != null)
                        {
                            ibanCopiedText.Visibility = Visibility.Visible;
                            DispatcherTimer tmr = new DispatcherTimer();
                            tmr.Interval = TimeSpan.FromMilliseconds(2000);
                            tmr.Tick += delegate
                            {
                                ibanCopiedText.Visibility = Visibility.Collapsed;
                                tmr.Stop();
                            };
                            tmr.Start();
                        }
                    }
                    catch { }
                };
            }

            TextBlock changelogLink = _window.FindName("ChangelogLink") as TextBlock;
            if (changelogLink != null && _changelogOverlay != null)
            {
                changelogLink.MouseLeftButtonDown += delegate { ShowOverlay(_changelogOverlay); };
            }

            if (_closeChangelogButton != null && _changelogOverlay != null)
            {
                _closeChangelogButton.Click += delegate { HideOverlay(_changelogOverlay); };
            }

            if (_changelogOverlay != null)
            {
                _changelogOverlay.MouseLeftButtonDown += delegate(object s, MouseButtonEventArgs e)
                {
                    if (e.OriginalSource == _changelogOverlay)
                    {
                        e.Handled = true;
                        HideOverlay(_changelogOverlay);
                    }
                };
            }

            if (_thankYouCloseBtn != null)
            {
                _thankYouCloseBtn.Click += delegate { CloseWindowSmoothly(); };
            }

            if (_thankYouSupportBtn != null && _qrOverlay != null)
            {
                _thankYouSupportBtn.Click += delegate { ShowOverlay(_qrOverlay); };
            }

            if (_pathTextBox != null)
            {
                _pathTextBox.TextChanged += delegate
                {
                    CheckExistingInstallation();
                    SyncDetectedInstallSelection();
                };
            }

            if (_browseButton != null)
            {
                _browseButton.Click += delegate
                {
                    string currentPath = _pathTextBox != null ? _pathTextBox.Text : "";
                    string picked = ModernFolderPicker.PickFolder(
                        _window,
                        MsgSelectFolder,
                        "${isCz ? 'Vybrat složku' : 'Vybrať priečinok'}",
                        currentPath
                    );
                    if (!string.IsNullOrEmpty(picked) && _pathTextBox != null)
                    {
                        _pathTextBox.Text = picked;
                        CheckExistingInstallation();
                    }
                };
            }

            if (_uninstallButton != null)
            {
                _uninstallButton.Click += delegate { StartUninstall(); };
            }

            if (_installButton != null)
            {
                _installButton.Click += delegate
                {
                    if (_isInstalledDone)
                    {
                        if (_thankYouOverlay != null)
                            ShowOverlay(_thankYouOverlay);
                        else
                            CloseWindowSmoothly();
                        return;
                    }
                    StartInstall();
                };
            }
        }

        private static void CloseWindowSmoothly()
        {
            if (_isClosing || _window == null) return;
            _isClosing = true;
            if (!FxWindowTransitions || _mainWindowBorder == null)
            {
                _window.Close();
                return;
            }
            try
            {
                ScaleTransform ws;
                TranslateTransform wt;
                EnsureTransformGroup(_mainWindowBorder, out ws, out wt);

                CubicEase easeIn = new CubicEase();
                easeIn.EasingMode = EasingMode.EaseIn;
                Duration dur = new Duration(TimeSpan.FromMilliseconds(185));

                DoubleAnimation fadeOut = new DoubleAnimation(0.0, dur);
                fadeOut.EasingFunction = easeIn;
                DoubleAnimation scaleOut = new DoubleAnimation(0.965, dur);
                scaleOut.EasingFunction = easeIn;
                DoubleAnimation slideOut = new DoubleAnimation(10.0, dur);
                slideOut.EasingFunction = easeIn;

                _mainWindowBorder.BeginAnimation(UIElement.OpacityProperty, fadeOut);
                ws.BeginAnimation(ScaleTransform.ScaleXProperty, scaleOut);
                ws.BeginAnimation(ScaleTransform.ScaleYProperty, scaleOut);
                wt.BeginAnimation(TranslateTransform.YProperty, slideOut);

                DispatcherTimer closeTmr = new DispatcherTimer();
                closeTmr.Interval = TimeSpan.FromMilliseconds(195);
                closeTmr.Tick += delegate
                {
                    closeTmr.Stop();
                    try { _window.Close(); } catch { }
                };
                closeTmr.Start();
            }
            catch
            {
                _window.Close();
            }
        }

        private static void OpenUrlSafe(string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return;
            string trimmed = url.Trim();
            if (!trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) &&
                !trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                return;
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo(trimmed);
                psi.UseShellExecute = true;
                Process.Start(psi);
            }
            catch { }
        }

        private static FrameworkElement GetOverlayInnerContent(UIElement ov)
        {
            if (ov == _qrOverlay) return _qrCardBorder;
            if (ov == _changelogOverlay) return _changelogCardBorder;
            if (ov == _thankYouOverlay) return _thankYouContent;
            if (ov == _qrFullscreenOverlay) return _qrFullscreenImage;
            return null;
        }

        private static string GetOverlayTransitionMode(UIElement ov)
        {
            if (ov == _thankYouOverlay) return "page";
            if (ov == _qrFullscreenOverlay) return "zoom";
            return "modal";
        }

        private static void UpdateUnderlyingPageDepth()
        {
            if (!FxWindowTransitions) return;
            try
            {
                bool hasThankYou = _thankYouOverlay != null && _activeOverlays.Contains(_thankYouOverlay);
                bool hasTopModal = false;
                for (int i = 0; i < _activeOverlays.Count; i++)
                {
                    if (_activeOverlays[i] != _thankYouOverlay)
                    {
                        hasTopModal = true;
                        break;
                    }
                }

                QuarticEase ease = new QuarticEase();
                ease.EasingMode = EasingMode.EaseOut;
                Duration dur = new Duration(TimeSpan.FromMilliseconds(300));

                if (_mainContentPanel != null)
                {
                    ScaleTransform ms;
                    TranslateTransform mt;
                    EnsureTransformGroup(_mainContentPanel, out ms, out mt);

                    double targetScale = hasThankYou ? 0.962 : (hasTopModal ? 0.976 : 1.0);
                    double targetX = hasThankYou ? -28.0 : 0.0;
                    double targetOpacity = hasThankYou ? 0.16 : (hasTopModal ? 0.68 : 1.0);

                    DoubleAnimation sa = new DoubleAnimation(targetScale, dur);
                    sa.EasingFunction = ease;
                    DoubleAnimation xa = new DoubleAnimation(targetX, dur);
                    xa.EasingFunction = ease;
                    DoubleAnimation oa = new DoubleAnimation(targetOpacity, dur);
                    oa.EasingFunction = ease;

                    ms.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                    ms.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                    mt.BeginAnimation(TranslateTransform.XProperty, xa);
                    _mainContentPanel.BeginAnimation(UIElement.OpacityProperty, oa);

                    if (FxGlassBlur)
                    {
                        bool shouldBlur = hasTopModal && !hasThankYou;
                        BlurEffect blur = _mainContentPanel.Effect as BlurEffect;
                        if (shouldBlur)
                        {
                            if (blur == null)
                            {
                                blur = new BlurEffect();
                                blur.Radius = 0.0;
                                blur.RenderingBias = RenderingBias.Performance;
                                _mainContentPanel.Effect = blur;
                            }
                            DoubleAnimation ba = new DoubleAnimation(4.5, dur);
                            ba.EasingFunction = ease;
                            blur.BeginAnimation(BlurEffect.RadiusProperty, ba);
                        }
                        else if (blur != null)
                        {
                            DoubleAnimation ba = new DoubleAnimation(0.0, new Duration(TimeSpan.FromMilliseconds(220)));
                            ba.EasingFunction = ease;
                            ba.Completed += delegate
                            {
                                if (_activeOverlays.Count == 0 && _mainContentPanel != null)
                                    _mainContentPanel.Effect = null;
                            };
                            blur.BeginAnimation(BlurEffect.RadiusProperty, ba);
                        }
                    }
                }

                if (hasThankYou && _thankYouContent != null)
                {
                    ScaleTransform ts;
                    TranslateTransform tt;
                    EnsureTransformGroup(_thankYouContent, out ts, out tt);

                    double tyScale = hasTopModal ? 0.974 : 1.0;
                    double tyOpacity = hasTopModal ? 0.68 : 1.0;

                    DoubleAnimation tsa = new DoubleAnimation(tyScale, dur);
                    tsa.EasingFunction = ease;
                    DoubleAnimation toa = new DoubleAnimation(tyOpacity, dur);
                    toa.EasingFunction = ease;

                    ts.BeginAnimation(ScaleTransform.ScaleXProperty, tsa);
                    ts.BeginAnimation(ScaleTransform.ScaleYProperty, tsa);
                    _thankYouContent.BeginAnimation(UIElement.OpacityProperty, toa);
                }
            }
            catch { }
        }

        private static void ShowOverlay(UIElement ov)
        {
            if (ov == null) return;
            try
            {
                DispatcherTimer pendingTimer;
                if (_overlayHideTimers.TryGetValue(ov, out pendingTimer))
                {
                    pendingTimer.Stop();
                    _overlayHideTimers.Remove(ov);
                }

                if (!_activeOverlays.Contains(ov))
                    _activeOverlays.Add(ov);

                ov.IsHitTestVisible = true;
                FrameworkElement inner = GetOverlayInnerContent(ov);
                string mode = GetOverlayTransitionMode(ov);

                if (FxWindowTransitions)
                {
                    ov.Opacity = 0.0;
                    ov.Visibility = Visibility.Visible;

                    QuarticEase easeOut = new QuarticEase();
                    easeOut.EasingMode = EasingMode.EaseOut;

                    Duration scrimDur = new Duration(TimeSpan.FromMilliseconds(mode == "page" ? 290 : 230));
                    DoubleAnimation scrimFade = new DoubleAnimation(0.0, 1.0, scrimDur);
                    scrimFade.EasingFunction = easeOut;
                    ov.BeginAnimation(UIElement.OpacityProperty, scrimFade);

                    if (inner != null)
                    {
                        ScaleTransform st;
                        TranslateTransform tt;
                        EnsureTransformGroup(inner, out st, out tt);

                        if (mode == "page")
                        {
                            inner.Opacity = 0.0;
                            st.ScaleX = 0.985;
                            st.ScaleY = 0.985;
                            tt.X = 44.0;
                            tt.Y = 0.0;

                            Duration pageDur = new Duration(TimeSpan.FromMilliseconds(360));
                            DoubleAnimation ia = new DoubleAnimation(0.0, 1.0, pageDur);
                            ia.EasingFunction = easeOut;
                            DoubleAnimation xa = new DoubleAnimation(44.0, 0.0, pageDur);
                            xa.EasingFunction = easeOut;
                            DoubleAnimation sa = new DoubleAnimation(0.985, 1.0, pageDur);
                            sa.EasingFunction = easeOut;

                            inner.BeginAnimation(UIElement.OpacityProperty, ia);
                            tt.BeginAnimation(TranslateTransform.XProperty, xa);
                            st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                            st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        }
                        else if (mode == "zoom")
                        {
                            inner.Opacity = 0.0;
                            st.ScaleX = 0.86;
                            st.ScaleY = 0.86;
                            tt.X = 0.0;
                            tt.Y = 0.0;

                            Duration zoomDur = new Duration(TimeSpan.FromMilliseconds(280));
                            DoubleAnimation ia = new DoubleAnimation(0.0, 1.0, zoomDur);
                            ia.EasingFunction = easeOut;
                            DoubleAnimation sa = new DoubleAnimation(0.86, 1.0, zoomDur);
                            sa.EasingFunction = easeOut;

                            inner.BeginAnimation(UIElement.OpacityProperty, ia);
                            st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                            st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        }
                        else
                        {
                            inner.Opacity = 0.0;
                            st.ScaleX = 0.94;
                            st.ScaleY = 0.94;
                            tt.X = 0.0;
                            tt.Y = 22.0;

                            Duration cardDur = new Duration(TimeSpan.FromMilliseconds(300));
                            BackEase subtleOvershoot = new BackEase();
                            subtleOvershoot.Amplitude = 0.14;
                            subtleOvershoot.EasingMode = EasingMode.EaseOut;

                            DoubleAnimation ia = new DoubleAnimation(0.0, 1.0, new Duration(TimeSpan.FromMilliseconds(240)));
                            ia.EasingFunction = easeOut;
                            DoubleAnimation ya = new DoubleAnimation(22.0, 0.0, cardDur);
                            ya.EasingFunction = easeOut;
                            DoubleAnimation sa = new DoubleAnimation(0.94, 1.0, cardDur);
                            sa.EasingFunction = subtleOvershoot;

                            inner.BeginAnimation(UIElement.OpacityProperty, ia);
                            tt.BeginAnimation(TranslateTransform.YProperty, ya);
                            st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                            st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        }
                    }

                    UpdateUnderlyingPageDepth();
                }
                else
                {
                    ov.Opacity = 1.0;
                    ov.Visibility = Visibility.Visible;
                    if (inner != null) inner.Opacity = 1.0;
                }
            }
            catch
            {
                ov.Opacity = 1.0;
                ov.Visibility = Visibility.Visible;
            }
        }

        private static void HideOverlay(UIElement ov)
        {
            if (ov == null) return;
            try
            {
                _activeOverlays.Remove(ov);
                ov.IsHitTestVisible = false;
                FrameworkElement inner = GetOverlayInnerContent(ov);
                string mode = GetOverlayTransitionMode(ov);

                if (FxWindowTransitions)
                {
                    UpdateUnderlyingPageDepth();

                    CubicEase easeIn = new CubicEase();
                    easeIn.EasingMode = EasingMode.EaseIn;
                    Duration outDur = new Duration(TimeSpan.FromMilliseconds(200));

                    DoubleAnimation oa = new DoubleAnimation(0.0, outDur);
                    oa.EasingFunction = easeIn;
                    ov.BeginAnimation(UIElement.OpacityProperty, oa);

                    if (inner != null)
                    {
                        ScaleTransform st;
                        TranslateTransform tt;
                        EnsureTransformGroup(inner, out st, out tt);

                        DoubleAnimation ia = new DoubleAnimation(0.0, outDur);
                        ia.EasingFunction = easeIn;
                        inner.BeginAnimation(UIElement.OpacityProperty, ia);

                        if (mode == "page")
                        {
                            DoubleAnimation xa = new DoubleAnimation(34.0, outDur);
                            xa.EasingFunction = easeIn;
                            tt.BeginAnimation(TranslateTransform.XProperty, xa);
                        }
                        else if (mode == "zoom")
                        {
                            DoubleAnimation sa = new DoubleAnimation(0.88, outDur);
                            sa.EasingFunction = easeIn;
                            st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                            st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        }
                        else
                        {
                            DoubleAnimation ya = new DoubleAnimation(14.0, outDur);
                            ya.EasingFunction = easeIn;
                            DoubleAnimation sa = new DoubleAnimation(0.955, outDur);
                            sa.EasingFunction = easeIn;
                            tt.BeginAnimation(TranslateTransform.YProperty, ya);
                            st.BeginAnimation(ScaleTransform.ScaleXProperty, sa);
                            st.BeginAnimation(ScaleTransform.ScaleYProperty, sa);
                        }
                    }

                    DispatcherTimer oldTimer;
                    if (_overlayHideTimers.TryGetValue(ov, out oldTimer))
                    {
                        oldTimer.Stop();
                        _overlayHideTimers.Remove(ov);
                    }

                    DispatcherTimer hideTimer = new DispatcherTimer();
                    hideTimer.Interval = TimeSpan.FromMilliseconds(215);
                    hideTimer.Tick += delegate
                    {
                        hideTimer.Stop();
                        _overlayHideTimers.Remove(ov);
                        if (!_activeOverlays.Contains(ov))
                        {
                            ov.Visibility = Visibility.Collapsed;
                        }
                    };
                    _overlayHideTimers[ov] = hideTimer;
                    hideTimer.Start();
                }
                else
                {
                    ov.Visibility = Visibility.Collapsed;
                }
            }
            catch
            {
                ov.Visibility = Visibility.Collapsed;
            }
        }

        private static void InvokeShakeAnimation(UIElement element)
        {
            if (!FxShakeError || element == null) return;
            try
            {
                ScaleTransform st;
                TranslateTransform tt;
                EnsureTransformGroup(element, out st, out tt);
                DoubleAnimation anim = new DoubleAnimation(-7.0, 7.0, new Duration(TimeSpan.FromMilliseconds(42)));
                anim.AutoReverse = true;
                anim.RepeatBehavior = new RepeatBehavior(3);
                anim.FillBehavior = FillBehavior.Stop;
                anim.Completed += delegate
                {
                    try { tt.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(0.0, new Duration(TimeSpan.FromMilliseconds(60)))); } catch { }
                };
                tt.BeginAnimation(TranslateTransform.XProperty, anim);
            }
            catch { }
        }

        private static void InvokeParticleBurst()
        {
            if (!FxParticleBurst || _particleCanvas == null) return;
            try
            {
                _particleCanvas.Children.Clear();
                Random rnd = new Random();
                SolidColorBrush accentBrush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(AccentHex));
                SolidColorBrush whiteBrush = new SolidColorBrush(Color.FromArgb(220, 255, 255, 255));

                for (int i = 0; i < 30; i++)
                {
                    System.Windows.Shapes.Ellipse el = new System.Windows.Shapes.Ellipse();
                    double size = rnd.Next(4, 9);
                    el.Width = size;
                    el.Height = size;
                    el.Fill = (i % 2 == 0) ? accentBrush : whiteBrush;
                    el.Opacity = 1.0;

                    Canvas.SetLeft(el, 270.0);
                    Canvas.SetTop(el, 400.0);

                    TranslateTransform tt = new TranslateTransform();
                    el.RenderTransform = tt;
                    _particleCanvas.Children.Add(el);

                    double angle = rnd.NextDouble() * Math.PI * 2.0;
                    double speed = rnd.Next(60, 220);
                    double dx = Math.Cos(angle) * speed;
                    double dy = Math.Sin(angle) * speed - rnd.Next(40, 120);
                    Duration dur = new Duration(TimeSpan.FromMilliseconds(rnd.Next(500, 900)));

                    tt.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(0.0, dx, dur));
                    tt.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0.0, dy, dur));
                    el.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(1.0, 0.0, dur));
                }
            }
            catch { }
        }

        private static string GetTargetInstallPath(string basePath)
        {
            if (string.IsNullOrWhiteSpace(basePath)) return "";
            if (string.IsNullOrWhiteSpace(InstallRelativePath)) return basePath;
            return Path.Combine(basePath, InstallRelativePath);
        }

        private static void CheckExistingInstallation()
        {
            if (_pathTextBox == null || _uninstallButton == null || _installButton == null) return;
            string p = (_pathTextBox.Text ?? "").Trim();
            if (!string.IsNullOrWhiteSpace(p) && Directory.Exists(p))
            {
                string logFile = Path.Combine(GetTargetInstallPath(p), "install.log");
                if (File.Exists(logFile))
                {
                    bool wasCollapsed = _uninstallButton.Visibility != Visibility.Visible;
                    _uninstallButton.Visibility = Visibility.Visible;
                    if (wasCollapsed && FxWindowTransitions)
                    {
                        try
                        {
                            CubicEase ease = new CubicEase();
                            ease.EasingMode = EasingMode.EaseOut;
                            DoubleAnimation fadeIn = new DoubleAnimation(0.0, 1.0, new Duration(TimeSpan.FromMilliseconds(220)));
                            fadeIn.EasingFunction = ease;
                            _uninstallButton.BeginAnimation(UIElement.OpacityProperty, fadeIn);
                        }
                        catch { }
                    }
                    if (!_isInstalledDone) _installButton.Content = MsgUpdate;
                    return;
                }
            }
            _uninstallButton.Visibility = Visibility.Collapsed;
            if (!_isInstalledDone) _installButton.Content = MsgInstall;
        }

        private static string NormalizeDirPath(string path)
        {
            if (string.IsNullOrWhiteSpace(path)) return "";
            string p = path.Trim().Replace('/', '\\\\');
            while (p.Length > 3 && p.EndsWith("\\\\"))
            {
                p = p.Substring(0, p.Length - 1);
            }
            return p;
        }

        private static string StripLauncherPrefix(string rawSubPath)
        {
            if (string.IsNullOrWhiteSpace(rawSubPath)) return "";
            string s = rawSubPath.Trim().Replace('/', '\\\\');
            if (s.Length >= 2 && char.IsLetter(s[0]) && s[1] == ':')
            {
                s = s.Substring(2);
            }
            s = s.TrimStart('\\\\');

            string[] prefixes = new string[]
            {
                "Program Files (x86)\\\\Steam\\\\steamapps\\\\common\\\\",
                "Program Files\\\\Steam\\\\steamapps\\\\common\\\\",
                "Games\\\\SteamLibrary\\\\steamapps\\\\common\\\\",
                "Games\\\\Steam\\\\steamapps\\\\common\\\\",
                "SteamLibrary\\\\steamapps\\\\common\\\\",
                "Steam\\\\steamapps\\\\common\\\\",
                "steamapps\\\\common\\\\",
                "Program Files (x86)\\\\Epic Games\\\\",
                "Program Files\\\\Epic Games\\\\",
                "Games\\\\Epic Games\\\\",
                "Epic Games\\\\",
                "Program Files (x86)\\\\GOG Galaxy\\\\Games\\\\",
                "Program Files\\\\GOG Galaxy\\\\Games\\\\",
                "Games\\\\GOG Games\\\\",
                "GOG Galaxy\\\\Games\\\\",
                "GOG Games\\\\",
                "Program Files\\\\ModifiableWindowsApps\\\\",
                "Games\\\\XboxGames\\\\",
                "XboxGames\\\\",
                "Program Files (x86)\\\\Ubisoft\\\\Ubisoft Game Launcher\\\\games\\\\",
                "Program Files\\\\Ubisoft\\\\Ubisoft Game Launcher\\\\games\\\\",
                "Ubisoft\\\\Ubisoft Game Launcher\\\\games\\\\",
                "Ubisoft Game Launcher\\\\games\\\\",
                "Program Files\\\\EA Games\\\\",
                "Program Files (x86)\\\\EA Games\\\\",
                "Program Files (x86)\\\\Origin Games\\\\",
                "Program Files\\\\Origin Games\\\\",
                "EA Games\\\\",
                "Origin Games\\\\",
                "Games\\\\",
                "Hry\\\\",
                "PCGames\\\\"
            };

            bool changed = true;
            while (changed)
            {
                changed = false;
                for (int i = 0; i < prefixes.Length; i++)
                {
                    if (s.StartsWith(prefixes[i], StringComparison.OrdinalIgnoreCase) && s.Length > prefixes[i].Length)
                    {
                        s = s.Substring(prefixes[i].Length).TrimStart('\\\\');
                        changed = true;
                        break;
                    }
                }
            }
            return s.TrimEnd('\\\\');
        }

        private static string GetRootGameFolderName(string bareTarget)
        {
            if (string.IsNullOrWhiteSpace(bareTarget)) return "";
            int idx = bareTarget.IndexOf('\\\\');
            return idx > 0 ? bareTarget.Substring(0, idx) : bareTarget;
        }

        private static string ResolveMatchingCandidatePath(string baseDir, string fullSubPath, string bareTarget)
        {
            string normBase = NormalizeDirPath(baseDir);
            if (string.IsNullOrWhiteSpace(normBase) || !Directory.Exists(normBase)) return "";

            if (!string.IsNullOrWhiteSpace(fullSubPath) &&
                (normBase.EndsWith("\\\\" + fullSubPath, StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(normBase, fullSubPath, StringComparison.OrdinalIgnoreCase)))
            {
                return normBase;
            }

            if (!string.IsNullOrWhiteSpace(bareTarget))
            {
                if (normBase.EndsWith("\\\\" + bareTarget, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(Path.GetFileName(normBase), bareTarget, StringComparison.OrdinalIgnoreCase))
                {
                    return normBase;
                }

                // Handle nested bare target like "The Riftbreaker\\Content" when manifest points to "...\\The Riftbreaker"
                int slashIdx = bareTarget.IndexOf('\\\\');
                if (slashIdx > 0)
                {
                    string rootFolder = bareTarget.Substring(0, slashIdx);
                    string nestedRel = bareTarget.Substring(slashIdx + 1);
                    if (string.Equals(Path.GetFileName(normBase), rootFolder, StringComparison.OrdinalIgnoreCase))
                    {
                        string deeper = Path.Combine(normBase, nestedRel);
                        if (Directory.Exists(deeper)) return NormalizeDirPath(deeper);
                        return normBase;
                    }
                }
            }
            return "";
        }

        private static void AddDetectedInstall(List<DetectedInstallation> results, HashSet<string> seen, string platform, string path)
        {
            string norm = NormalizeDirPath(path);
            if (string.IsNullOrWhiteSpace(norm)) return;
            try
            {
                if (!Directory.Exists(norm)) return;
                if (seen.Add(norm))
                {
                    results.Add(new DetectedInstallation(platform, norm));
                }
            }
            catch { }
        }

        private static bool IsSystemTopDir(string dirName)
        {
            if (string.IsNullOrWhiteSpace(dirName)) return true;
            string n = dirName.Trim().ToLowerInvariant();
            if (n.StartsWith("$") || n.StartsWith(".")) return true;
            string[] skip = new string[]
            {
                "windows", "system volume information", "perflogs", "recovery",
                "msocache", "config.msi", "programdata", "users", "documents and settings",
                "intel", "amd", "nvidia", "drivers", "boot", "efi", "onedrivetemp",
                "program files", "program files (x86)", "found.000", "recycler"
            };
            for (int i = 0; i < skip.Length; i++)
            {
                if (n == skip[i]) return true;
            }
            return false;
        }

        private static List<string> CollectTopLevelScanDirs(List<string> driveRoots)
        {
            List<string> topDirs = new List<string>();
            for (int d = 0; d < driveRoots.Count; d++)
            {
                try
                {
                    string[] subs = Directory.GetDirectories(driveRoots[d]);
                    for (int s = 0; s < subs.Length; s++)
                    {
                        string name = Path.GetFileName(subs[s]);
                        if (!IsSystemTopDir(name))
                        {
                            topDirs.Add(subs[s]);
                        }
                    }
                }
                catch { }
            }
            return topDirs;
        }

        private static void SearchDrivesAndFirstLevel(
            List<DetectedInstallation> results,
            HashSet<string> seen,
            string platform,
            List<string> driveRoots,
            List<string> topLevelDirs,
            string fullSubPath,
            string bareTarget,
            string[] libraryRoots)
        {
            // Layer 2 & 3: Standard platform libraries + direct drive root on EVERY ready drive
            for (int d = 0; d < driveRoots.Count; d++)
            {
                string root = driveRoots[d];
                if (!string.IsNullOrWhiteSpace(bareTarget))
                {
                    AddDetectedInstall(results, seen, platform, Path.Combine(root, bareTarget));
                }
                if (!string.IsNullOrWhiteSpace(fullSubPath) && !string.Equals(fullSubPath, bareTarget, StringComparison.OrdinalIgnoreCase))
                {
                    AddDetectedInstall(results, seen, platform, Path.Combine(root, fullSubPath));
                }
                for (int r = 0; r < libraryRoots.Length; r++)
                {
                    string libBase = Path.Combine(root, libraryRoots[r]);
                    if (!string.IsNullOrWhiteSpace(bareTarget))
                    {
                        AddDetectedInstall(results, seen, platform, Path.Combine(libBase, bareTarget));
                    }
                    if (!string.IsNullOrWhiteSpace(fullSubPath) && !string.Equals(fullSubPath, bareTarget, StringComparison.OrdinalIgnoreCase))
                    {
                        AddDetectedInstall(results, seen, platform, Path.Combine(libBase, fullSubPath));
                    }
                }
            }

            // Layer 4: 1st-level subfolders on EVERY ready drive (e.g. G:\\Gamesky\\TheRiftbreaker, F:\\Hry\\TheRiftbreaker)
            if (!string.IsNullOrWhiteSpace(bareTarget))
            {
                for (int t = 0; t < topLevelDirs.Count; t++)
                {
                    try
                    {
                        string cand = Path.Combine(topLevelDirs[t], bareTarget);
                        AddDetectedInstall(results, seen, platform, cand);
                    }
                    catch { }
                }
            }
        }

        private static List<string> GetSteamLibraryRoots()
        {
            List<string> steamDirs = new List<string>();
            HashSet<string> unique = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            Action<string> addSteamDir = delegate(string p)
            {
                string n = NormalizeDirPath(p);
                if (!string.IsNullOrWhiteSpace(n) && Directory.Exists(n) && unique.Add(n))
                    steamDirs.Add(n);
            };
            try
            {
                using (RegistryKey sk = Registry.CurrentUser.OpenSubKey("Software\\\\Valve\\\\Steam"))
                {
                    if (sk != null && sk.GetValue("SteamPath") != null)
                        addSteamDir(sk.GetValue("SteamPath").ToString());
                }
            }
            catch { }
            try
            {
                using (RegistryKey sk2 = Registry.LocalMachine.OpenSubKey("SOFTWARE\\\\WOW6432Node\\\\Valve\\\\Steam"))
                {
                    if (sk2 != null && sk2.GetValue("InstallPath") != null)
                        addSteamDir(sk2.GetValue("InstallPath").ToString());
                }
            }
            catch { }
            addSteamDir("C:\\\\Program Files (x86)\\\\Steam");
            addSteamDir("C:\\\\Program Files\\\\Steam");

            List<string> libs = new List<string>();
            HashSet<string> uniqueLibs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < steamDirs.Count; i++)
            {
                if (uniqueLibs.Add(steamDirs[i])) libs.Add(steamDirs[i]);
                try
                {
                    string vdfPath = Path.Combine(steamDirs[i], "steamapps\\\\libraryfolders.vdf");
                    if (!File.Exists(vdfPath)) continue;
                    string content = File.ReadAllText(vdfPath);
                    MatchCollection matches = Regex.Matches(content, @"""path""\\s+""([^""]+)""");
                    foreach (Match m in matches)
                    {
                        string lib = NormalizeDirPath(m.Groups[1].Value.Replace("\\\\\\\\", "\\\\"));
                        if (!string.IsNullOrWhiteSpace(lib) && Directory.Exists(lib) && uniqueLibs.Add(lib))
                            libs.Add(lib);
                    }
                }
                catch { }
            }
            return libs;
        }

        private static void FindSteamManifestInstalls(
            List<DetectedInstallation> results,
            HashSet<string> seen,
            string appId,
            string fullSubPath,
            string bareTarget)
        {
            if (!string.IsNullOrWhiteSpace(appId))
            {
                string[] regPaths = new string[]
                {
                    "SOFTWARE\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Uninstall\\\\Steam App " + appId,
                    "SOFTWARE\\\\WOW6432Node\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Uninstall\\\\Steam App " + appId
                };
                RegistryKey[] hives = new RegistryKey[] { Registry.LocalMachine, Registry.CurrentUser };
                for (int h = 0; h < hives.Length; h++)
                {
                    for (int r = 0; r < regPaths.Length; r++)
                    {
                        try
                        {
                            using (RegistryKey rk = hives[h].OpenSubKey(regPaths[r]))
                            {
                                if (rk != null && rk.GetValue("InstallLocation") != null)
                                {
                                    string loc = NormalizeDirPath(rk.GetValue("InstallLocation").ToString());
                                    if (!string.IsNullOrWhiteSpace(loc) && Directory.Exists(loc))
                                    {
                                        string resolved = ResolveMatchingCandidatePath(loc, fullSubPath, bareTarget);
                                        AddDetectedInstall(results, seen, "steam", !string.IsNullOrWhiteSpace(resolved) ? resolved : loc);
                                    }
                                }
                            }
                        }
                        catch { }
                    }
                }
            }

            List<string> libs = GetSteamLibraryRoots();
            for (int l = 0; l < libs.Count; l++)
            {
                try
                {
                    if (!string.IsNullOrWhiteSpace(appId))
                    {
                        string acfPath = Path.Combine(libs[l], "steamapps\\\\appmanifest_" + appId + ".acf");
                        if (File.Exists(acfPath))
                        {
                            string acf = File.ReadAllText(acfPath);
                            Match dirMatch = Regex.Match(acf, @"""installdir""\\s+""([^""]+)""");
                            if (dirMatch.Success)
                            {
                                string gameDir = Path.Combine(libs[l], "steamapps\\\\common\\\\" + dirMatch.Groups[1].Value);
                                if (Directory.Exists(gameDir))
                                {
                                    string resolved = ResolveMatchingCandidatePath(gameDir, fullSubPath, bareTarget);
                                    AddDetectedInstall(results, seen, "steam", !string.IsNullOrWhiteSpace(resolved) ? resolved : gameDir);
                                }
                            }
                        }
                    }

                    if (!string.IsNullOrWhiteSpace(bareTarget))
                    {
                        AddDetectedInstall(results, seen, "steam", Path.Combine(libs[l], "steamapps\\\\common\\\\" + bareTarget));
                    }
                    if (!string.IsNullOrWhiteSpace(fullSubPath))
                    {
                        AddDetectedInstall(results, seen, "steam", Path.Combine(libs[l], fullSubPath));
                    }
                }
                catch { }
            }
        }

        private static void FindEpicManifestInstalls(
            List<DetectedInstallation> results,
            HashSet<string> seen,
            string fullSubPath,
            string bareTarget)
        {
            if (string.IsNullOrWhiteSpace(bareTarget) && string.IsNullOrWhiteSpace(fullSubPath)) return;
            List<string> manifestDirs = new List<string>();
            try
            {
                string progData = Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData);
                if (!string.IsNullOrWhiteSpace(progData))
                    manifestDirs.Add(Path.Combine(progData, "Epic\\\\EpicGamesLauncher\\\\Data\\\\Manifests"));
            }
            catch { }
            manifestDirs.Add("C:\\\\ProgramData\\\\Epic\\\\EpicGamesLauncher\\\\Data\\\\Manifests");

            HashSet<string> visitedDirs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int m = 0; m < manifestDirs.Count; m++)
            {
                string mDir = manifestDirs[m];
                if (!visitedDirs.Add(mDir) || !Directory.Exists(mDir)) continue;
                try
                {
                    string[] files = Directory.GetFiles(mDir, "*.item");
                    for (int f = 0; f < files.Length; f++)
                    {
                        try
                        {
                            string txt = File.ReadAllText(files[f]);
                            Match match = Regex.Match(txt, @"""InstallLocation""\\s*:\\s*""([^""]+)""");
                            if (!match.Success) continue;
                            string loc = match.Groups[1].Value.Replace("\\\\\\\\", "\\\\").Replace("/", "\\\\");
                            string resolved = ResolveMatchingCandidatePath(loc, fullSubPath, bareTarget);
                            if (!string.IsNullOrWhiteSpace(resolved))
                            {
                                AddDetectedInstall(results, seen, "epic", resolved);
                            }
                        }
                        catch { }
                    }
                }
                catch { }
            }
        }

        private static void FindRegistryLauncherInstalls(
            List<DetectedInstallation> results,
            HashSet<string> seen,
            string platform,
            string[] regRootPaths,
            string[] valueNames,
            string fullSubPath,
            string bareTarget)
        {
            if (string.IsNullOrWhiteSpace(bareTarget) && string.IsNullOrWhiteSpace(fullSubPath)) return;
            RegistryKey[] hives = new RegistryKey[] { Registry.LocalMachine, Registry.CurrentUser };
            for (int h = 0; h < hives.Length; h++)
            {
                for (int r = 0; r < regRootPaths.Length; r++)
                {
                    try
                    {
                        using (RegistryKey rootKey = hives[h].OpenSubKey(regRootPaths[r]))
                        {
                            if (rootKey == null) continue;
                            string[] subNames = rootKey.GetSubKeyNames();
                            for (int s = 0; s < subNames.Length; s++)
                            {
                                try
                                {
                                    using (RegistryKey sub = rootKey.OpenSubKey(subNames[s]))
                                    {
                                        if (sub == null) continue;
                                        for (int v = 0; v < valueNames.Length; v++)
                                        {
                                            object val = sub.GetValue(valueNames[v]);
                                            if (val == null) continue;
                                            string loc = val.ToString();
                                            string resolved = ResolveMatchingCandidatePath(loc, fullSubPath, bareTarget);
                                            if (!string.IsNullOrWhiteSpace(resolved))
                                            {
                                                AddDetectedInstall(results, seen, platform, resolved);
                                            }
                                        }
                                    }
                                }
                                catch { }
                            }
                        }
                    }
                    catch { }
                }
            }
        }

        private static string GetPlatformLabel(string plat)
        {
            if (plat == "steam") return "STEAM";
            if (plat == "xbox") return "XBOX";
            if (plat == "ubisoft") return "UBISOFT";
            if (plat == "epic") return "EPIC";
            if (plat == "gog") return "GOG";
            if (plat == "ea") return "EA";
            return (plat ?? "").ToUpperInvariant();
        }

        private static string GetPlatformBadgeBg(string plat)
        {
            if (plat == "steam") return "#1A2B3C";
            if (plat == "xbox") return "#107C10";
            if (plat == "ubisoft") return "#0070FF";
            if (plat == "epic") return "#2A2A2A";
            if (plat == "gog") return "#5C2F82";
            if (plat == "ea") return "#FF4747";
            return "#333333";
        }

        private static string GetPlatformBadgeFg(string plat)
        {
            if (plat == "steam") return "#66C0F4";
            return "#FFFFFF";
        }

        private static void SyncDetectedInstallSelection()
        {
            if (_detectedChipBorders.Count == 0 || _pathTextBox == null) return;
            string current = NormalizeDirPath(_pathTextBox.Text);
            Brush accentBrush = null;
            Brush surfaceBrush = null;
            try
            {
                accentBrush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(AccentHex));
                surfaceBrush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(SurfaceHex));
            }
            catch { }

            for (int i = 0; i < _detectedChipBorders.Count; i++)
            {
                Border chip = _detectedChipBorders[i];
                string chipPath = chip.Tag as string;
                bool active = !string.IsNullOrEmpty(chipPath) && string.Equals(chipPath, current, StringComparison.OrdinalIgnoreCase);
                try
                {
                    if (active && accentBrush != null)
                    {
                        chip.BorderBrush = accentBrush;
                        Color ac = (Color)ColorConverter.ConvertFromString(AccentHex);
                        chip.Background = new SolidColorBrush(Color.FromArgb(46, ac.R, ac.G, ac.B));
                        chip.Opacity = 1.0;
                    }
                    else
                    {
                        chip.BorderBrush = new SolidColorBrush(Color.FromArgb(64, 255, 255, 255));
                        if (surfaceBrush != null) chip.Background = surfaceBrush;
                        chip.Opacity = 0.84;
                    }
                }
                catch { }
            }
        }

        private static void RenderDetectedInstallations()
        {
            if (_detectedInstallsContainer == null || _detectedInstallsPanel == null) return;
            _detectedInstallsPanel.Children.Clear();
            _detectedChipBorders.Clear();

            if (_detectedInstallations.Count < 2)
            {
                _detectedInstallsContainer.Visibility = Visibility.Collapsed;
                return;
            }

            if (_detectedInstallsLabel != null)
            {
                _detectedInstallsLabel.Text = string.Format(MsgDetectedInstalls, _detectedInstallations.Count);
            }

            Brush mainTextBrush = Brushes.White;
            try { mainTextBrush = new SolidColorBrush((Color)ColorConverter.ConvertFromString(MainTextHex)); } catch { }

            for (int i = 0; i < _detectedInstallations.Count; i++)
            {
                DetectedInstallation item = _detectedInstallations[i];
                Border chip = new Border();
                chip.Tag = item.Path;
                chip.CornerRadius = new CornerRadius(5);
                chip.BorderThickness = new Thickness(1);
                chip.Padding = new Thickness(5, 3, 7, 3);
                chip.Margin = new Thickness(0, 0, 6, 0);
                chip.Cursor = Cursors.Hand;
                chip.SnapsToDevicePixels = true;
                chip.ToolTip = GetPlatformLabel(item.Platform) + ": " + item.Path;

                StackPanel sp = new StackPanel();
                sp.Orientation = Orientation.Horizontal;
                sp.VerticalAlignment = VerticalAlignment.Center;

                Border platBadge = new Border();
                platBadge.CornerRadius = new CornerRadius(3);
                platBadge.Padding = new Thickness(4, 1, 4, 1);
                platBadge.Margin = new Thickness(0, 0, 5, 0);
                platBadge.VerticalAlignment = VerticalAlignment.Center;
                try { platBadge.Background = new SolidColorBrush((Color)ColorConverter.ConvertFromString(GetPlatformBadgeBg(item.Platform))); } catch { }

                TextBlock platTxt = new TextBlock();
                platTxt.Text = GetPlatformLabel(item.Platform);
                platTxt.FontSize = 8;
                platTxt.FontWeight = FontWeights.Bold;
                try { platTxt.Foreground = new SolidColorBrush((Color)ColorConverter.ConvertFromString(GetPlatformBadgeFg(item.Platform))); } catch { }
                platBadge.Child = platTxt;

                TextBlock pathTxt = new TextBlock();
                pathTxt.Text = item.Path;
                pathTxt.FontSize = 10;
                pathTxt.Foreground = mainTextBrush;
                pathTxt.MaxWidth = 175;
                pathTxt.TextTrimming = TextTrimming.CharacterEllipsis;
                pathTxt.VerticalAlignment = VerticalAlignment.Center;

                sp.Children.Add(platBadge);
                sp.Children.Add(pathTxt);
                chip.Child = sp;

                string targetPath = item.Path;
                chip.MouseLeftButtonDown += delegate(object s, MouseButtonEventArgs e)
                {
                    e.Handled = true;
                    if (_isBusy || _pathTextBox == null) return;
                    _pathTextBox.Text = targetPath;
                    CheckExistingInstallation();
                    SyncDetectedInstallSelection();
                };
                chip.MouseEnter += delegate
                {
                    if (!_isBusy) chip.Opacity = 1.0;
                };
                chip.MouseLeave += delegate
                {
                    SyncDetectedInstallSelection();
                };

                _detectedChipBorders.Add(chip);
                _detectedInstallsPanel.Children.Add(chip);
            }

            _detectedInstallsContainer.Visibility = Visibility.Visible;
            SyncDetectedInstallSelection();
        }

        private static void AutoDetectGamePath()
        {
            if (PlatformSearchConfigs.Length == 0 && string.IsNullOrWhiteSpace(SteamAppId)) return;

            _detectedInstallations.Clear();
            HashSet<string> seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            List<string> driveRoots = new List<string>();
            try
            {
                DriveInfo[] drives = DriveInfo.GetDrives();
                for (int d = 0; d < drives.Length; d++)
                {
                    try
                    {
                        if (!drives[d].IsReady) continue;
                        if (drives[d].DriveType == DriveType.CDRom) continue;
                        driveRoots.Add(drives[d].RootDirectory.FullName);
                    }
                    catch { }
                }
            }
            catch { }

            List<string> topLevelDirs = CollectTopLevelScanDirs(driveRoots);

            for (int c = 0; c < PlatformSearchConfigs.Length; c++)
            {
                PlatformConfig cfg = PlatformSearchConfigs[c];
                string plat = cfg.Platform;
                string fullSubPath = (cfg.SubPath ?? "").Trim().Replace('/', '\\\\').Trim('\\\\');
                string bareTarget = StripLauncherPrefix(fullSubPath);

                if (plat == "steam")
                {
                    FindSteamManifestInstalls(_detectedInstallations, seen, SteamAppId, fullSubPath, bareTarget);
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "steam", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "Program Files (x86)\\\\Steam\\\\steamapps\\\\common",
                            "Program Files\\\\Steam\\\\steamapps\\\\common",
                            "SteamLibrary\\\\steamapps\\\\common",
                            "Steam\\\\steamapps\\\\common",
                            "Games\\\\SteamLibrary\\\\steamapps\\\\common",
                            "Games\\\\Steam\\\\steamapps\\\\common"
                        }
                    );
                }
                else if (plat == "epic")
                {
                    FindEpicManifestInstalls(_detectedInstallations, seen, fullSubPath, bareTarget);
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "epic", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "Epic Games",
                            "Program Files\\\\Epic Games",
                            "Program Files (x86)\\\\Epic Games",
                            "Games\\\\Epic Games"
                        }
                    );
                }
                else if (plat == "gog")
                {
                    FindRegistryLauncherInstalls(
                        _detectedInstallations, seen, "gog",
                        new string[] { "SOFTWARE\\\\WOW6432Node\\\\GOG.com\\\\Games", "SOFTWARE\\\\GOG.com\\\\Games" },
                        new string[] { "path", "PATH", "workingDir" },
                        fullSubPath, bareTarget
                    );
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "gog", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "GOG Games",
                            "GOG Galaxy\\\\Games",
                            "Program Files (x86)\\\\GOG Galaxy\\\\Games",
                            "Program Files\\\\GOG Galaxy\\\\Games",
                            "Games\\\\GOG Games",
                            "Games"
                        }
                    );
                }
                else if (plat == "xbox")
                {
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "xbox", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "XboxGames",
                            "Games\\\\XboxGames",
                            "Program Files\\\\ModifiableWindowsApps",
                            "PCGames",
                            "Xgames"
                        }
                    );
                }
                else if (plat == "ubisoft")
                {
                    FindRegistryLauncherInstalls(
                        _detectedInstallations, seen, "ubisoft",
                        new string[] { "SOFTWARE\\\\WOW6432Node\\\\Ubisoft\\\\Launcher\\\\Installs", "SOFTWARE\\\\Ubisoft\\\\Launcher\\\\Installs" },
                        new string[] { "InstallDir" },
                        fullSubPath, bareTarget
                    );
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "ubisoft", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "Program Files (x86)\\\\Ubisoft\\\\Ubisoft Game Launcher\\\\games",
                            "Program Files\\\\Ubisoft\\\\Ubisoft Game Launcher\\\\games",
                            "Ubisoft\\\\Ubisoft Game Launcher\\\\games",
                            "Ubisoft Game Launcher\\\\games"
                        }
                    );
                }
                else if (plat == "ea")
                {
                    FindRegistryLauncherInstalls(
                        _detectedInstallations, seen, "ea",
                        new string[]
                        {
                            "SOFTWARE\\\\WOW6432Node\\\\EA Games",
                            "SOFTWARE\\\\EA Games",
                            "SOFTWARE\\\\WOW6432Node\\\\Origin Games",
                            "SOFTWARE\\\\Origin Games"
                        },
                        new string[] { "Install Dir", "InstallLocation" },
                        fullSubPath, bareTarget
                    );
                    SearchDrivesAndFirstLevel(
                        _detectedInstallations, seen, "ea", driveRoots, topLevelDirs, fullSubPath, bareTarget,
                        new string[]
                        {
                            "EA Games",
                            "Program Files\\\\EA Games",
                            "Program Files (x86)\\\\Origin Games",
                            "Origin Games"
                        }
                    );
                }
            }

            if (PlatformSearchConfigs.Length == 0 && !string.IsNullOrWhiteSpace(SteamAppId))
            {
                FindSteamManifestInstalls(_detectedInstallations, seen, SteamAppId, "", "");
            }

            if (_detectedInstallations.Count > 0 && _pathTextBox != null)
            {
                _pathTextBox.Text = _detectedInstallations[0].Path;
                CheckExistingInstallation();
            }
            RenderDetectedInstallations();
        }

        private static bool IsPathValidForGame(string selectedPath)
        {
            if (AllValidationPaths.Length == 0) return true;
            string normSel = NormalizeDirPath(selectedPath);
            string selLeaf = Path.GetFileName(normSel);
            for (int i = 0; i < AllValidationPaths.Length; i++)
            {
                string vp = AllValidationPaths[i];
                if (string.IsNullOrWhiteSpace(vp)) continue;
                string normVp = vp.Trim().Replace('/', '\\\\').Trim('\\\\');
                string bareVp = StripLauncherPrefix(normVp);
                string vpLeaf = Path.GetFileName(bareVp);

                if (normSel.EndsWith("\\\\" + normVp, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(normSel, normVp, StringComparison.OrdinalIgnoreCase))
                    return true;
                if (!string.IsNullOrWhiteSpace(bareVp) &&
                    (normSel.EndsWith("\\\\" + bareVp, StringComparison.OrdinalIgnoreCase) ||
                     string.Equals(selLeaf, bareVp, StringComparison.OrdinalIgnoreCase)))
                    return true;
                if (!string.IsNullOrWhiteSpace(vpLeaf) && string.Equals(selLeaf, vpLeaf, StringComparison.OrdinalIgnoreCase))
                    return true;
                if (Directory.Exists(Path.Combine(normSel, normVp)) || File.Exists(Path.Combine(normSel, normVp)))
                    return true;
                if (!string.IsNullOrWhiteSpace(bareVp) &&
                    (Directory.Exists(Path.Combine(normSel, bareVp)) || File.Exists(Path.Combine(normSel, bareVp))))
                    return true;

                // Handle nested Xbox-style path (e.g. "Game\\Content" when user selected "Game")
                string bareRoot = GetRootGameFolderName(bareVp);
                if (!string.IsNullOrWhiteSpace(bareRoot) && !string.Equals(bareRoot, bareVp, StringComparison.OrdinalIgnoreCase))
                {
                    if (string.Equals(selLeaf, bareRoot, StringComparison.OrdinalIgnoreCase))
                    {
                        string nestedRel = bareVp.Substring(bareRoot.Length).TrimStart('\\\\');
                        string nestedCand = Path.Combine(normSel, nestedRel);
                        if (Directory.Exists(nestedCand))
                        {
                            if (_pathTextBox != null) _pathTextBox.Text = nestedCand;
                            return true;
                        }
                    }
                }
            }
            return false;
        }

        private static bool CheckAndCloseRunningGame(string selectedPath)
        {
            List<Process> running = new List<Process>();
            try
            {
                string checkRoot = selectedPath.TrimEnd('\\\\', '/');
                if (string.Equals(Path.GetFileName(checkRoot), "Content", StringComparison.OrdinalIgnoreCase))
                {
                    string parent = Path.GetDirectoryName(checkRoot);
                    if (!string.IsNullOrWhiteSpace(parent)) checkRoot = parent;
                }

                Process[] procs = Process.GetProcesses();
                for (int i = 0; i < procs.Length; i++)
                {
                    try
                    {
                        string fileName = procs[i].MainModule.FileName;
                        if (!string.IsNullOrWhiteSpace(fileName) &&
                            fileName.StartsWith(checkRoot, StringComparison.OrdinalIgnoreCase))
                        {
                            running.Add(procs[i]);
                        }
                    }
                    catch { }
                }
            }
            catch { }

            if (running.Count > 0)
            {
                List<string> names = new List<string>();
                for (int i = 0; i < running.Count; i++)
                {
                    if (!names.Contains(running[i].ProcessName)) names.Add(running[i].ProcessName);
                }
                WinForms.DialogResult dr = WinForms.MessageBox.Show(
                    string.Format(MsgRunningGame, string.Join(", ", names.ToArray())),
                    MsgRunningGameTitle,
                    WinForms.MessageBoxButtons.YesNo,
                    WinForms.MessageBoxIcon.Warning
                );
                if (dr == WinForms.DialogResult.Yes)
                {
                    for (int i = 0; i < running.Count; i++)
                    {
                        try { running[i].Kill(); } catch { }
                    }
                    Thread.Sleep(1100);
                    return true;
                }
                return false;
            }
            return true;
        }

        private static void SetBusyState(bool busy)
        {
            _isBusy = busy;
            if (_installButton != null)
            {
                _installButton.Opacity = busy ? 0.5 : 1.0;
                _installButton.IsHitTestVisible = !busy;
            }
            if (_uninstallButton != null)
            {
                _uninstallButton.Opacity = busy ? 0.5 : 1.0;
                _uninstallButton.IsHitTestVisible = !busy;
            }
            if (_closeButton != null)
            {
                _closeButton.Opacity = busy ? 0.5 : 1.0;
                _closeButton.IsHitTestVisible = !busy;
            }
            if (_browseButton != null)
            {
                _browseButton.Visibility = busy ? Visibility.Collapsed : Visibility.Visible;
            }
            if (_detectedInstallsContainer != null)
            {
                _detectedInstallsContainer.IsEnabled = !busy;
                _detectedInstallsContainer.Opacity = busy ? 0.5 : 1.0;
            }
        }

        private static string ExpandSpecialVars(string pathTemplate)
        {
            if (string.IsNullOrWhiteSpace(pathTemplate)) return "";
            string res = pathTemplate;
            res = res.Replace("%DOCUMENTS%", Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments));
            res = res.Replace("%APPDATA%", Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData));
            res = res.Replace("%LOCALAPPDATA%", Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData));
            res = res.Replace("%USERPROFILE%", Environment.GetFolderPath(Environment.SpecialFolder.UserProfile));
            return Environment.ExpandEnvironmentVariables(res);
        }

        private static void StartInstall()
        {
            if (_isBusy || _pathTextBox == null) return;
            string selectedPath = (_pathTextBox.Text ?? "").Trim();
            if (string.IsNullOrWhiteSpace(selectedPath) || !Directory.Exists(selectedPath))
            {
                InvokeShakeAnimation(_installButton);
                WinForms.MessageBox.Show(MsgNoPath, MsgInvalidPathTitle, WinForms.MessageBoxButtons.OK, WinForms.MessageBoxIcon.Warning);
                return;
            }

            if (!IsPathValidForGame(selectedPath))
            {
                InvokeShakeAnimation(_installButton);
                WinForms.DialogResult cont = WinForms.MessageBox.Show(
                    "Zvolená zložka nezodpovedá očakávanej ceste (" + ValidationPathPrimary + ").\\n\\nChcete napriek tomu pokračovať v inštalácii?",
                    MsgInvalidPathTitle,
                    WinForms.MessageBoxButtons.YesNo,
                    WinForms.MessageBoxIcon.Warning
                );
                if (cont != WinForms.DialogResult.Yes) return;
            }

            if (!CheckAndCloseRunningGame(selectedPath)) return;

            SetBusyState(true);
            if (_verifiedIcon != null) _verifiedIcon.Visibility = Visibility.Collapsed;
            if (_installProgress != null) _installProgress.IsIndeterminate = true;
            if (_statusText != null) _statusText.Text = MsgInstalling;
            if (_progressPercent != null) _progressPercent.Text = "0%";

            string targetInstallPath = GetTargetInstallPath(selectedPath);

            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    if (!Directory.Exists(targetInstallPath))
                        Directory.CreateDirectory(targetInstallPath);

                    string backupDir = Path.Combine(targetInstallPath, "Backup_Preklad");
                    string logPath = Path.Combine(targetInstallPath, "install.log");
                    List<string> logLines = new List<string>();
                    logLines.Add("--- Install started " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " ---");

                    Stream resStream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourcePayloadName);
                    if (resStream == null)
                        throw new InvalidOperationException("Chýba vnútorný archív súborov (AegisPayload.zip).");

                    using (resStream)
                    using (ZipArchive archive = new ZipArchive(resStream, ZipArchiveMode.Read))
                    {
                        List<ZipArchiveEntry> payloadEntries = new List<ZipArchiveEntry>();
                        List<ZipArchiveEntry> postToolEntries = new List<ZipArchiveEntry>();
                        string postPrefix = (UsePostTool && !string.IsNullOrWhiteSpace(PostToolFolder))
                            ? PostToolFolder.Replace('\\\\', '/').Trim('/') + "/"
                            : "";

                        foreach (ZipArchiveEntry entry in archive.Entries)
                        {
                            if (string.IsNullOrEmpty(entry.Name)) continue;
                            string norm = entry.FullName.Replace('\\\\', '/').TrimStart('/');
                            if (string.Equals(norm, "banner.jpg", StringComparison.OrdinalIgnoreCase)) continue;
                            if (string.Equals(norm, "qrcode.jpg", StringComparison.OrdinalIgnoreCase)) continue;
                            if (string.Equals(norm, "logo.png", StringComparison.OrdinalIgnoreCase)) continue;
                            if (norm.StartsWith("audio/", StringComparison.OrdinalIgnoreCase)) continue;
                            if (!string.IsNullOrEmpty(postPrefix) && norm.StartsWith(postPrefix, StringComparison.OrdinalIgnoreCase))
                            {
                                postToolEntries.Add(entry);
                                continue;
                            }
                            payloadEntries.Add(entry);
                        }

                        int total = payloadEntries.Count;
                        _window.Dispatcher.BeginInvoke(new Action(delegate
                        {
                            if (_installProgress != null)
                            {
                                _installProgress.IsIndeterminate = false;
                                _installProgress.Maximum = total > 0 ? total : 100;
                                _installProgress.Value = 0;
                            }
                        }));

                        for (int i = 0; i < total; i++)
                        {
                            ZipArchiveEntry entry = payloadEntries[i];
                            string relWinPath = entry.FullName.Replace('/', '\\\\').TrimStart('\\\\');
                            string destFile = Path.Combine(targetInstallPath, relWinPath);
                            string destDir = Path.GetDirectoryName(destFile);
                            if (!string.IsNullOrEmpty(destDir) && !Directory.Exists(destDir))
                                Directory.CreateDirectory(destDir);

                            if (File.Exists(destFile))
                            {
                                string backupFile = Path.Combine(backupDir, relWinPath);
                                string bDir = Path.GetDirectoryName(backupFile);
                                if (!string.IsNullOrEmpty(bDir) && !Directory.Exists(bDir))
                                    Directory.CreateDirectory(bDir);
                                if (!File.Exists(backupFile))
                                    File.Copy(destFile, backupFile, false);
                                logLines.Add("BACKUP:" + relWinPath);
                            }
                            else
                            {
                                logLines.Add("NEW:" + relWinPath);
                            }

                            using (Stream src = entry.Open())
                            using (FileStream dst = new FileStream(destFile, FileMode.Create, FileAccess.Write, FileShare.None))
                            {
                                src.CopyTo(dst);
                            }

                            if (UseExtraFile && !string.IsNullOrWhiteSpace(ExtraFileName) && !string.IsNullOrWhiteSpace(ExtraFileDest) &&
                                string.Equals(entry.Name, ExtraFileName, StringComparison.OrdinalIgnoreCase))
                            {
                                try
                                {
                                    string extraRoot = ExpandSpecialVars(ExtraFileDest);
                                    if (!string.IsNullOrWhiteSpace(extraRoot))
                                    {
                                        if (!Directory.Exists(extraRoot)) Directory.CreateDirectory(extraRoot);
                                        File.Copy(destFile, Path.Combine(extraRoot, entry.Name), true);
                                    }
                                }
                                catch { }
                            }

                            int current = i + 1;
                            int pct = total > 0 ? (int)Math.Floor((current * 100.0) / total) : 100;
                            _window.Dispatcher.BeginInvoke(new Action(delegate
                            {
                                if (_installProgress != null) _installProgress.Value = current;
                                if (_progressPercent != null) _progressPercent.Text = pct.ToString() + "%";
                            }));
                        }

                        if (UsePostTool && postToolEntries.Count > 0 && !string.IsNullOrWhiteSpace(PostToolScript))
                        {
                            bool runTool = true;
                            if (PromptPostTool)
                            {
                                WinForms.DialogResult pr = WinForms.MessageBox.Show(
                                    string.Format(MsgPostToolPrompt, PostToolScript),
                                    "Text Tool",
                                    WinForms.MessageBoxButtons.YesNo,
                                    WinForms.MessageBoxIcon.Question
                                );
                                runTool = (pr == WinForms.DialogResult.Yes);
                            }
                            if (runTool)
                            {
                                string toolOutRoot = Path.Combine(targetInstallPath, PostToolFolder);
                                for (int k = 0; k < postToolEntries.Count; k++)
                                {
                                    ZipArchiveEntry te = postToolEntries[k];
                                    string rel = te.FullName.Replace('/', '\\\\').TrimStart('\\\\');
                                    string outFile = Path.Combine(targetInstallPath, rel);
                                    string outDir = Path.GetDirectoryName(outFile);
                                    if (!string.IsNullOrEmpty(outDir) && !Directory.Exists(outDir))
                                        Directory.CreateDirectory(outDir);
                                    using (Stream s = te.Open())
                                    using (FileStream fs = new FileStream(outFile, FileMode.Create, FileAccess.Write))
                                    {
                                        s.CopyTo(fs);
                                    }
                                }

                                string scriptFull = Path.Combine(toolOutRoot, PostToolScript);
                                if (File.Exists(scriptFull))
                                {
                                    ProcessStartInfo psi = new ProcessStartInfo();
                                    psi.WorkingDirectory = toolOutRoot;
                                    psi.UseShellExecute = true;
                                    if (scriptFull.EndsWith(".py", StringComparison.OrdinalIgnoreCase))
                                    {
                                        psi.FileName = "python";
                                        psi.Arguments = "\\"" + scriptFull + "\\"";
                                    }
                                    else
                                    {
                                        psi.FileName = scriptFull;
                                    }
                                    try
                                    {
                                        Process p = Process.Start(psi);
                                        if (p != null) p.WaitForExit();
                                    }
                                    catch { }
                                }
                            }
                        }

                        if (UseNoobTool && !string.IsNullOrWhiteSpace(NoobToolExecutable))
                        {
                            string noobFull = Path.Combine(targetInstallPath, NoobToolExecutable);
                            if (File.Exists(noobFull))
                            {
                                string noobDir = Path.GetDirectoryName(noobFull);
                                ProcessStartInfo npsi = new ProcessStartInfo();
                                npsi.WorkingDirectory = !string.IsNullOrEmpty(noobDir) ? noobDir : targetInstallPath;
                                npsi.UseShellExecute = true;
                                if (noobFull.EndsWith(".py", StringComparison.OrdinalIgnoreCase))
                                {
                                    npsi.FileName = "python";
                                    npsi.Arguments = "\\"" + noobFull + "\\"";
                                }
                                else
                                {
                                    npsi.FileName = noobFull;
                                }
                                try
                                {
                                    Process np = Process.Start(npsi);
                                    if (np != null) np.WaitForExit();
                                }
                                catch { }
                            }
                        }
                    }

                    File.WriteAllLines(logPath, logLines.ToArray(), Encoding.UTF8);

                    _window.Dispatcher.BeginInvoke(new Action(delegate
                    {
                        SetBusyState(false);
                        _isInstalledDone = true;
                        if (_installProgress != null)
                        {
                            _installProgress.IsIndeterminate = false;
                            _installProgress.Value = _installProgress.Maximum;
                        }
                        if (_statusText != null) _statusText.Text = MsgInstalled;
                        if (_progressPercent != null) _progressPercent.Text = "100%";
                        if (_verifiedIcon != null) _verifiedIcon.Visibility = Visibility.Visible;
                        if (_installButton != null) _installButton.Content = MsgDone;
                        if (_closeButton != null)
                        {
                            _closeButton.Opacity = 0.5;
                            _closeButton.IsHitTestVisible = false;
                        }
                        CheckExistingInstallation();
                        InvokeParticleBurst();
                    }));
                }
                catch (UnauthorizedAccessException)
                {
                    _window.Dispatcher.BeginInvoke(new Action(delegate
                    {
                        SetBusyState(false);
                        if (_installProgress != null) { _installProgress.IsIndeterminate = false; _installProgress.Value = 0; }
                        if (_statusText != null) _statusText.Text = MsgReady;
                        if (_progressPercent != null) _progressPercent.Text = "0%";
                        WinForms.MessageBox.Show(MsgAdminNeeded, MsgInvalidPathTitle, WinForms.MessageBoxButtons.OK, WinForms.MessageBoxIcon.Warning);
                    }));
                }
                catch (Exception ex)
                {
                    _window.Dispatcher.BeginInvoke(new Action(delegate
                    {
                        SetBusyState(false);
                        if (_installProgress != null) { _installProgress.IsIndeterminate = false; _installProgress.Value = 0; }
                        if (_statusText != null) _statusText.Text = MsgReady;
                        if (_progressPercent != null) _progressPercent.Text = "0%";
                        WinForms.MessageBox.Show("Chyba inštalácie:\\n" + ex.Message, MsgInvalidPathTitle, WinForms.MessageBoxButtons.OK, WinForms.MessageBoxIcon.Error);
                    }));
                }
            });
        }

        private static void StartUninstall()
        {
            if (_isBusy || _pathTextBox == null) return;
            string selectedPath = (_pathTextBox.Text ?? "").Trim();
            if (string.IsNullOrWhiteSpace(selectedPath) || !Directory.Exists(selectedPath)) return;

            WinForms.DialogResult dr = WinForms.MessageBox.Show(
                MsgConfirmUninstall,
                MsgInvalidPathTitle,
                WinForms.MessageBoxButtons.YesNo,
                WinForms.MessageBoxIcon.Question
            );
            if (dr != WinForms.DialogResult.Yes) return;

            SetBusyState(true);
            if (_statusText != null) _statusText.Text = MsgUninstalling;
            if (_installProgress != null) _installProgress.IsIndeterminate = true;

            string targetInstallPath = GetTargetInstallPath(selectedPath);

            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    string logPath = Path.Combine(targetInstallPath, "install.log");
                    string backupDir = Path.Combine(targetInstallPath, "Backup_Preklad");
                    if (File.Exists(logPath))
                    {
                        string[] lines = File.ReadAllLines(logPath, Encoding.UTF8);
                        int total = lines.Length > 0 ? lines.Length : 1;
                        _window.Dispatcher.BeginInvoke(new Action(delegate
                        {
                            if (_installProgress != null)
                            {
                                _installProgress.IsIndeterminate = false;
                                _installProgress.Maximum = total;
                                _installProgress.Value = 0;
                            }
                        }));

                        for (int i = 0; i < lines.Length; i++)
                        {
                            string line = lines[i];
                            if (line.StartsWith("NEW:"))
                            {
                                string f = Path.Combine(targetInstallPath, line.Substring(4));
                                if (File.Exists(f)) File.Delete(f);
                            }
                            else if (line.StartsWith("BACKUP:"))
                            {
                                string rel = line.Substring(7);
                                string b = Path.Combine(backupDir, rel);
                                string d = Path.Combine(targetInstallPath, rel);
                                if (File.Exists(b))
                                {
                                    File.Copy(b, d, true);
                                    File.Delete(b);
                                }
                            }
                            int step = i + 1;
                            int pct = (int)Math.Floor((step * 100.0) / total);
                            _window.Dispatcher.BeginInvoke(new Action(delegate
                            {
                                if (_installProgress != null) _installProgress.Value = step;
                                if (_progressPercent != null) _progressPercent.Text = pct.ToString() + "%";
                            }));
                        }

                        File.Delete(logPath);
                        if (Directory.Exists(backupDir))
                        {
                            try { Directory.Delete(backupDir, true); } catch { }
                        }
                    }

                    _window.Dispatcher.BeginInvoke(new Action(delegate
                    {
                        SetBusyState(false);
                        _isInstalledDone = false;
                        if (_installProgress != null) { _installProgress.IsIndeterminate = false; _installProgress.Value = 0; }
                        if (_statusText != null) _statusText.Text = MsgUninstalled;
                        if (_progressPercent != null) _progressPercent.Text = "0%";
                        if (_verifiedIcon != null) _verifiedIcon.Visibility = Visibility.Collapsed;
                        CheckExistingInstallation();
                    }));
                }
                catch (Exception ex)
                {
                    _window.Dispatcher.BeginInvoke(new Action(delegate
                    {
                        SetBusyState(false);
                        if (_installProgress != null) { _installProgress.IsIndeterminate = false; _installProgress.Value = 0; }
                        WinForms.MessageBox.Show("Chyba odinštalácie:\\n" + ex.Message, MsgInvalidPathTitle, WinForms.MessageBoxButtons.OK, WinForms.MessageBoxIcon.Error);
                    }));
                }
            });
        }
    }
}
`;
}
