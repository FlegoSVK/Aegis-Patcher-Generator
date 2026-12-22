export interface ExtractedThemePalette {
  textColorMain: string;
  textColorSecondary: string;
  colorBg: string;
  colorSurface: string;
  colorAccent: string;
  colorTextTitle: string;
  colorTextLink: string;
  colorTextStatus: string;
  colorTextButton: string;
  colorTextButtonPrimary: string;
  colorTextBadge: string;
}

export interface BannerColorAnalysis {
  swatches: string[];
  darkTheme: ExtractedThemePalette;
  lightTheme: ExtractedThemePalette;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface HSL {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const rgbToHex = ({ r, g, b }: RGB): string => {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

const rgbToHsl = ({ r, g, b }: RGB): HSL => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

  if (d !== 0) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6;
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return { h, s, l };
};

const hslToRgb = ({ h, s, l }: HSL): RGB => {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (h < 60) {
    rn = c; gn = x; bn = 0;
  } else if (h < 120) {
    rn = x; gn = c; bn = 0;
  } else if (h < 180) {
    rn = 0; gn = c; bn = x;
  } else if (h < 240) {
    rn = 0; gn = x; bn = c;
  } else if (h < 300) {
    rn = x; gn = 0; bn = c;
  } else {
    rn = c; gn = 0; bn = x;
  }

  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
};

const relativeLuminance = ({ r, g, b }: RGB): number => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const colorDistance = (a: RGB, b: RGB): number => {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

export const extractColorsFromBanner = (imageSrc: string): Promise<BannerColorAnalysis | null> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !imageSrc) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const targetW = 72;
        const targetH = 72;
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const data = ctx.getImageData(0, 0, targetW, targetH).data;

        // Quantize pixels into 24-step buckets
        const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const key = `${Math.floor(r / 24)}_${Math.floor(g / 24)}_${Math.floor(b / 24)}`;
          const entry = buckets.get(key);
          if (entry) {
            entry.r += r;
            entry.g += g;
            entry.b += b;
            entry.count += 1;
          } else {
            buckets.set(key, { r, g, b, count: 1 });
          }
        }

        const clusters = Array.from(buckets.values())
          .map((c) => {
            const rgb: RGB = {
              r: Math.round(c.r / c.count),
              g: Math.round(c.g / c.count),
              b: Math.round(c.b / c.count),
            };
            const hsl = rgbToHsl(rgb);
            // Weight vibrant, well-lit colors higher for accent discovery
            const chromaScore = hsl.s * (1 - Math.abs(hsl.l - 0.52) * 1.4);
            return { rgb, hsl, count: c.count, chromaScore };
          })
          .sort((a, b) => b.count - a.count);

        if (clusters.length === 0) {
          resolve(null);
          return;
        }

        // Pick up to 6 visually distinct swatches (mixing dominant + vibrant)
        const selectedSwatches: RGB[] = [];
        const addIfDistinct = (rgb: RGB, minDist = 42) => {
          if (selectedSwatches.length >= 6) return;
          if (!selectedSwatches.some((s) => colorDistance(s, rgb) < minDist)) {
            selectedSwatches.push(rgb);
          }
        };

        // Top vibrant accents first
        const byVibrancy = [...clusters].sort((a, b) => (b.chromaScore * Math.log(b.count + 2)) - (a.chromaScore * Math.log(a.count + 2)));
        for (const c of byVibrancy.slice(0, 12)) {
          addIfDistinct(c.rgb, 48);
          if (selectedSwatches.length >= 4) break;
        }
        // Fill remaining with dominant tones
        for (const c of clusters) {
          addIfDistinct(c.rgb, 38);
          if (selectedSwatches.length >= 6) break;
        }

        const dominantHsl = clusters[0].hsl;
        const accentCandidate = byVibrancy[0]?.hsl || dominantHsl;
        const secondaryAccentCandidate =
          byVibrancy.find((c) => Math.abs(c.hsl.h - accentCandidate.h) > 35 && c.hsl.s > 0.25)?.hsl || {
            h: (accentCandidate.h + 32) % 360,
            s: Math.max(0.45, accentCandidate.s),
            l: 0.65,
          };

        // --- Build Dark Theme Harmony ---
        const darkBgRgb = hslToRgb({
          h: dominantHsl.h,
          s: clamp(dominantHsl.s * 0.45, 0.08, 0.34),
          l: 0.08,
        });
        const darkSurfaceRgb = hslToRgb({
          h: dominantHsl.h,
          s: clamp(dominantHsl.s * 0.4, 0.08, 0.30),
          l: 0.145,
        });
        const darkAccentRgb = hslToRgb({
          h: accentCandidate.h,
          s: clamp(accentCandidate.s * 1.1, 0.38, 0.85),
          l: clamp(accentCandidate.l, 0.36, 0.54),
        });
        const darkMainTextRgb = hslToRgb({
          h: dominantHsl.h,
          s: 0.14,
          l: 0.96,
        });
        const darkSecTextRgb = hslToRgb({
          h: dominantHsl.h,
          s: clamp(dominantHsl.s * 0.35, 0.10, 0.28),
          l: 0.72,
        });
        const darkLinkRgb = hslToRgb({
          h: secondaryAccentCandidate.h,
          s: clamp(secondaryAccentCandidate.s * 1.05, 0.55, 0.95),
          l: 0.68,
        });
        const darkBtnPriHex = relativeLuminance(darkAccentRgb) > 0.34 ? '#0E110E' : '#F8FAF7';

        const darkTheme: ExtractedThemePalette = {
          colorBg: rgbToHex(darkBgRgb),
          colorSurface: rgbToHex(darkSurfaceRgb),
          colorAccent: rgbToHex(darkAccentRgb),
          textColorMain: rgbToHex(darkMainTextRgb),
          textColorSecondary: rgbToHex(darkSecTextRgb),
          colorTextTitle: rgbToHex(darkMainTextRgb),
          colorTextLink: rgbToHex(darkLinkRgb),
          colorTextStatus: rgbToHex(darkSecTextRgb),
          colorTextButton: rgbToHex(darkMainTextRgb),
          colorTextButtonPrimary: darkBtnPriHex,
          colorTextBadge: rgbToHex(darkMainTextRgb),
        };

        // --- Build Light Theme Harmony ---
        const lightBgRgb = hslToRgb({
          h: dominantHsl.h,
          s: clamp(dominantHsl.s * 0.25, 0.06, 0.22),
          l: 0.94,
        });
        const lightSurfaceRgb = hslToRgb({
          h: dominantHsl.h,
          s: clamp(dominantHsl.s * 0.22, 0.05, 0.20),
          l: 0.86,
        });
        const lightAccentRgb = hslToRgb({
          h: accentCandidate.h,
          s: clamp(accentCandidate.s * 1.05, 0.42, 0.85),
          l: clamp(accentCandidate.l, 0.30, 0.44),
        });
        const lightMainTextRgb = hslToRgb({
          h: dominantHsl.h,
          s: 0.20,
          l: 0.10,
        });
        const lightSecTextRgb = hslToRgb({
          h: dominantHsl.h,
          s: 0.16,
          l: 0.34,
        });
        const lightLinkRgb = hslToRgb({
          h: accentCandidate.h,
          s: clamp(accentCandidate.s, 0.5, 0.9),
          l: 0.32,
        });
        const lightBtnPriHex = relativeLuminance(lightAccentRgb) > 0.34 ? '#111411' : '#FFFFFF';

        const lightTheme: ExtractedThemePalette = {
          colorBg: rgbToHex(lightBgRgb),
          colorSurface: rgbToHex(lightSurfaceRgb),
          colorAccent: rgbToHex(lightAccentRgb),
          textColorMain: rgbToHex(lightMainTextRgb),
          textColorSecondary: rgbToHex(lightSecTextRgb),
          colorTextTitle: rgbToHex(lightMainTextRgb),
          colorTextLink: rgbToHex(lightLinkRgb),
          colorTextStatus: rgbToHex(lightSecTextRgb),
          colorTextButton: rgbToHex(lightMainTextRgb),
          colorTextButtonPrimary: lightBtnPriHex,
          colorTextBadge: rgbToHex(lightMainTextRgb),
        };

        resolve({
          swatches: selectedSwatches.map(rgbToHex),
          darkTheme,
          lightTheme,
        });
      } catch (err) {
        console.error('Banner color extraction error:', err);
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
};
