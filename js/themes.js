// Themes and app styles: color themes, contrast helpers and the skins (Classic, Candy, Notebook, Chalkboard, Terminal).
// Moved out of app.js as-is. Loaded just before app.js; see js/README.md.

const APP_THEMES = {
  parchment: {
    primary: "#efe4c8",
    light: "#f8f3e7",
    secondary: "#243447",
    accent: "#c8a24a",
    card: "rgba(255, 252, 242, 0.92)",
    border: "#d6c49a",
    text: "#1f2933",
    muted: "#5f6c7b",
    buttonText: "#ffffff"
  },

  midnight: {
    primary: "#111827",
    light: "#1f2937",
    secondary: "#334155",
    accent: "#93c5fd",
    card: "rgba(31, 41, 55, 0.94)",
    border: "#475569",
    text: "#f8fafc",
    muted: "#cbd5e1",
    buttonText: "#ffffff"
  },

  royal: {
    primary: "#dbeafe",
    light: "#eff6ff",
    secondary: "#1d4ed8",
    accent: "#f59e0b",
    card: "rgba(255, 255, 255, 0.88)",
    border: "#93c5fd",
    text: "#172033",
    muted: "#475569",
    buttonText: "#ffffff"
  },

  emerald: {
    primary: "#dff7ec",
    light: "#f0fdf4",
    secondary: "#047857",
    accent: "#d97706",
    card: "rgba(255, 255, 255, 0.86)",
    border: "#86efac",
    text: "#14342b",
    muted: "#4b635b",
    buttonText: "#ffffff"
  },

  crimson: {
    primary: "#fff1f2",
    light: "#fff7ed",
    secondary: "#9f1239",
    accent: "#f59e0b",
    card: "rgba(255, 255, 255, 0.88)",
    border: "#fda4af",
    text: "#30151c",
    muted: "#6b4b52",
    buttonText: "#ffffff"
  },

  violet: {
    primary: "#f3e8ff",
    light: "#faf5ff",
    secondary: "#6d28d9",
    accent: "#d6a700",
    card: "rgba(255, 255, 255, 0.88)",
    border: "#c4b5fd",
    text: "#241733",
    muted: "#62516f",
    buttonText: "#ffffff"
  },

  slate: {
    primary: "#e2e8f0",
    light: "#f8fafc",
    secondary: "#334155",
    accent: "#0ea5e9",
    card: "rgba(255, 255, 255, 0.9)",
    border: "#cbd5e1",
    text: "#0f172a",
    muted: "#475569",
    buttonText: "#ffffff"
  },

  olive: {
    primary: "#ece8d9",
    light: "#faf8ef",
    secondary: "#4d5d2f",
    accent: "#b45309",
    card: "rgba(255, 252, 242, 0.9)",
    border: "#c7bea0",
    text: "#25291c",
    muted: "#62664b",
    buttonText: "#ffffff"
  },
orange: {
  primary: "#fff1e7",
  light: "#fff8f1",
  secondary: "#ea580c",
  accent: "#fb923c",
  card: "rgba(255, 252, 247, 0.95)",
  border: "#fed7aa",
  text: "#2f1b0c",
  muted: "#7c4a24",
  buttonText: "#ffffff"
},

pink: {
  primary: "#fff1f7",
  light: "#fff8fb",
  secondary: "#db2777",
  accent: "#f472b6",
  card: "rgba(255, 250, 253, 0.95)",
  border: "#fbcfe8",
  text: "#3b1025",
  muted: "#7a294f",
  buttonText: "#ffffff"
},

teal: {
  primary: "#ecfeff",
  light: "#f8ffff",
  secondary: "#0f766e",
  accent: "#2dd4bf",
  card: "rgba(248, 255, 255, 0.95)",
  border: "#99f6e4",
  text: "#123532",
  muted: "#3f6f68",
  buttonText: "#ffffff"
},

sand: {
  primary: "#f5ead7",
  light: "#fffaf0",
  secondary: "#92400e",
  accent: "#d97706",
  card: "rgba(255, 250, 240, 0.95)",
  border: "#e7cda8",
  text: "#2d2115",
  muted: "#6b5a45",
  buttonText: "#ffffff"
},


moss: {
  primary: "#ddebd7",
  light: "#f5fbf1",
  secondary: "#355e3b",
  accent: "#e3b341",
  card: "rgba(247,252,244,0.95)",
  border: "#9fbc9c",
  text: "#1d2b20",
  muted: "#5f7362",
  buttonText: "#ffffff"
},

storm: {
  primary: "#d6dde8",
  light: "#f3f6fb",
  secondary: "#334155",
  accent: "#60a5fa",
  card: "rgba(248,251,255,0.94)",
  border: "#aebed3",
  text: "#18222d",
  muted: "#586575",
  buttonText: "#ffffff"
},

coffee: {
  primary: "#f2e3d5",
  light: "#fff8f2",
  secondary: "#7b4b2a",
  accent: "#f59e0b",
  card: "rgba(255,250,244,0.95)",
  border: "#d8b89a",
  text: "#2d1e15",
  muted: "#725747",
  buttonText: "#ffffff"
},

forest: {
  primary: "#d9f0e2",
  light: "#f4fcf7",
  secondary: "#14532d",
  accent: "#34d399",
  card: "rgba(246,253,248,0.95)",
  border: "#8cc7a3",
  text: "#173126",
  muted: "#557566",
  buttonText: "#ffffff"
},

obsidian: {
  primary: "#151821",
  light: "#1f2430",
  secondary: "#0b1120",
  accent: "#facc15",
  card: "rgba(26,30,40,0.97)",
  border: "#374151",
  text: "#f9fafb",
  muted: "#9ca3af",
  buttonText: "#ffffff"
},

wine: {
  primary: "#f8e4ea",
  light: "#fff5f7",
  secondary: "#881337",
  accent: "#fb7185",
  card: "rgba(255,248,250,0.95)",
  border: "#efb6c3",
  text: "#3b1020",
  muted: "#7b4a59",
  buttonText: "#ffffff"
},

ocean: {
  primary: "#dff4fb",
  light: "#f4fcff",
  secondary: "#0369a1",
  accent: "#38bdf8",
  card: "rgba(247,253,255,0.95)",
  border: "#93d5ec",
  text: "#123040",
  muted: "#4f7282",
  buttonText: "#ffffff"
},

charcoal: {
  primary: "#23272f",
  light: "#313641",
  secondary: "#111827",
  accent: "#f97316",
  card: "rgba(35,39,47,0.97)",
  border: "#4b5563",
  text: "#f8fafc",
  muted: "#cbd5e1",
  buttonText: "#ffffff"
},

antique: {
  primary: "#f4e7cf",
  light: "#fffaf0",
  secondary: "#8b5e34",
  accent: "#d97706",
  card: "rgba(255,251,243,0.95)",
  border: "#dcc29a",
  text: "#332417",
  muted: "#74614b",
  buttonText: "#ffffff"
},

glacier: {
  primary: "#e3f3ff",
  light: "#f6fbff",
  secondary: "#2563eb",
  accent: "#7dd3fc",
  card: "rgba(250,254,255,0.95)",
  border: "#abd8f0",
  text: "#172b3a",
  muted: "#5e7685",
  buttonText: "#ffffff"
},

polar: {
  primary: "#f0f8ff",
  light: "#f8fcff",
  secondary: "#0a0a0a",
  accent: "#2563eb",
  card: "rgba(248,252,255,0.92)",
  border: "#c5d5e8",
  text: "#060a10",
  muted: "#4a5568",
  buttonText: "#ffffff"
},

volcanic: {
  primary: "#100807",
  light: "#1c1209",
  secondary: "#e83010",
  accent: "#ff6b35",
  card: "rgba(28,18,9,0.97)",
  border: "#3d1a12",
  text: "#f5ece8",
  muted: "#a89088",
  buttonText: "#ffffff"
},

lemon: {
  primary: "#fffde7",
  light: "#fffff5",
  secondary: "#1a0050",
  accent: "#7c3aed",
  card: "rgba(255,253,235,0.95)",
  border: "#e8e098",
  text: "#1a1500",
  muted: "#5c5a40",
  buttonText: "#ffffff"
},

blueprint: {
  primary: "#f8f9ff",
  light: "#ffffff",
  secondary: "#003bdb",
  accent: "#3b82f6",
  card: "rgba(255,255,255,0.95)",
  border: "#c0cef8",
  text: "#0a1040",
  muted: "#4a5580",
  buttonText: "#ffffff"
},

jade_night: {
  primary: "#030c05",
  light: "#061409",
  secondary: "#00d97e",
  accent: "#34d399",
  card: "rgba(6,20,9,0.97)",
  border: "#0d3018",
  text: "#e0f5eb",
  muted: "#7ab892",
  buttonText: "#000000"
},

deep_sunset: {
  primary: "#fff5ef",
  light: "#fffbf8",
  secondary: "#4d0015",
  accent: "#c0001e",
  card: "rgba(255,251,248,0.95)",
  border: "#f0c4b0",
  text: "#200505",
  muted: "#6b4040",
  buttonText: "#ffffff"
},

arctic: {
  primary: "#f0f6fc",
  light: "#f8fbfe",
  secondary: "#001730",
  accent: "#0ea5e9",
  card: "rgba(248,251,254,0.95)",
  border: "#b0c8e0",
  text: "#050f1e",
  muted: "#4a6070",
  buttonText: "#ffffff"
},

neon_night: {
  primary: "#080714",
  light: "#110f20",
  secondary: "#8b00ff",
  accent: "#d946ef",
  card: "rgba(17,15,32,0.97)",
  border: "#2d1b50",
  text: "#f0eeff",
  muted: "#9988cc",
  buttonText: "#ffffff"
},

gold_noir: {
  primary: "#fdfbf5",
  light: "#fffef9",
  secondary: "#111009",
  accent: "#d4a011",
  card: "rgba(255,254,250,0.95)",
  border: "#e8dfc5",
  text: "#1a1608",
  muted: "#5c5440",
  buttonText: "#ffffff"
},

coral_deep: {
  primary: "#fff4f1",
  light: "#fff9f8",
  secondary: "#c0001e",
  accent: "#ff4d5a",
  card: "rgba(255,249,248,0.95)",
  border: "#f8c0b0",
  text: "#280008",
  muted: "#7a4040",
  buttonText: "#ffffff"
},

sapphire: {
  primary: "#e8f1ff",
  light: "#f7fbff",
  secondary: "#0047ff",
  accent: "#00a3ff",
  card: "rgba(249,252,255,0.95)",
  border: "#9dc5ff",
  text: "#061433",
  muted: "#405c8a",
  buttonText: "#ffffff"
},

sky_pop: {
  primary: "#e7fbff",
  light: "#f8feff",
  secondary: "#00a7e8",
  accent: "#38d6ff",
  card: "rgba(249,254,255,0.95)",
  border: "#9eeaff",
  text: "#062536",
  muted: "#3f7182",
  buttonText: "#ffffff"
},

cyan_glow: {
  primary: "#041018",
  light: "#071a24",
  secondary: "#00e5ff",
  accent: "#63ffda",
  card: "rgba(7,26,36,0.97)",
  border: "#124052",
  text: "#e8fbff",
  muted: "#91cbd6",
  buttonText: "#001014"
},

lime_burst: {
  primary: "#f1ffe7",
  light: "#fbfff7",
  secondary: "#36b300",
  accent: "#a3e635",
  card: "rgba(251,255,247,0.95)",
  border: "#b9f48e",
  text: "#143006",
  muted: "#4f762c",
  buttonText: "#ffffff"
},

spring: {
  primary: "#ebfff4",
  light: "#f8fffb",
  secondary: "#00a85a",
  accent: "#00d47e",
  card: "rgba(248,255,251,0.95)",
  border: "#96f0c0",
  text: "#06311d",
  muted: "#3f7356",
  buttonText: "#ffffff"
},

ruby: {
  primary: "#fff0f3",
  light: "#fff8f9",
  secondary: "#e0002a",
  accent: "#ff335c",
  card: "rgba(255,249,250,0.95)",
  border: "#ffb1c0",
  text: "#35000a",
  muted: "#834554",
  buttonText: "#ffffff"
},

scarlet: {
  primary: "#fff1ec",
  light: "#fff9f6",
  secondary: "#ff2a00",
  accent: "#ff8a00",
  card: "rgba(255,250,247,0.95)",
  border: "#ffb39f",
  text: "#3a0900",
  muted: "#8a4a3a",
  buttonText: "#ffffff"
},

cherry: {
  primary: "#160308",
  light: "#25060d",
  secondary: "#ff1744",
  accent: "#ff5f7d",
  card: "rgba(37,6,13,0.97)",
  border: "#5b1422",
  text: "#fff0f3",
  muted: "#e099a8",
  buttonText: "#ffffff"
},

magenta_pop: {
  primary: "#fff0fd",
  light: "#fff8ff",
  secondary: "#d900ff",
  accent: "#ff4fd8",
  card: "rgba(255,249,255,0.95)",
  border: "#efb3ff",
  text: "#32003b",
  muted: "#80448a",
  buttonText: "#ffffff"
},

orchid: {
  primary: "#f7edff",
  light: "#fcf8ff",
  secondary: "#9d00ff",
  accent: "#d946ef",
  card: "rgba(253,249,255,0.95)",
  border: "#d8b4fe",
  text: "#250036",
  muted: "#72458a",
  buttonText: "#ffffff"
},

sunburst: {
  primary: "#fff7d6",
  light: "#fffdf2",
  secondary: "#ffb300",
  accent: "#ff5c00",
  card: "rgba(255,253,244,0.95)",
  border: "#ffe08a",
  text: "#2f2200",
  muted: "#7b6322",
  buttonText: "#1f1600"
},

canary: {
  primary: "#fffde1",
  light: "#fffff5",
  secondary: "#f5d400",
  accent: "#111827",
  card: "rgba(255,255,247,0.95)",
  border: "#f2df62",
  text: "#1e1a00",
  muted: "#6f651f",
  buttonText: "#171200"
},

amber_glow: {
  primary: "#fff3df",
  light: "#fffaf2",
  secondary: "#f59e0b",
  accent: "#ef4444",
  card: "rgba(255,251,244,0.95)",
  border: "#f6c56e",
  text: "#2f1c05",
  muted: "#79582a",
  buttonText: "#ffffff"
},

tangerine: {
  primary: "#fff0e5",
  light: "#fff8f3",
  secondary: "#ff6a00",
  accent: "#ffd000",
  card: "rgba(255,250,246,0.95)",
  border: "#ffc28e",
  text: "#351600",
  muted: "#84502a",
  buttonText: "#ffffff"
},

candy: {
  primary: "#fff0f6",
  light: "#fff9fc",
  secondary: "#ff2da8",
  accent: "#00c2ff",
  card: "rgba(255,249,252,0.95)",
  border: "#ffabd6",
  text: "#360019",
  muted: "#884b68",
  buttonText: "#ffffff"
}
};

function _hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "").trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function _rgbToHex({ r, g, b }) {
  const toHex = value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function _mixHex(a, b, amount = 0.5) {
  const rgbA = _hexToRgb(a);
  const rgbB = _hexToRgb(b);
  if (!rgbA || !rgbB) return a;
  return _rgbToHex({
    r: rgbA.r + (rgbB.r - rgbA.r) * amount,
    g: rgbA.g + (rgbB.g - rgbA.g) * amount,
    b: rgbA.b + (rgbB.b - rgbA.b) * amount
  });
}

function _hexLuminance(hex) {
  const rgb = _hexToRgb(hex);
  if (!rgb) return 0.5;
  const convert = value => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * convert(rgb.r) + 0.7152 * convert(rgb.g) + 0.0722 * convert(rgb.b);
}

function _rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h /= 6;
  }
  return { h, s, l };
}

function _hslToRgb({ h, s, l }) {
  if (s === 0) {
    const gray = l * 255;
    return { r: gray, g: gray, b: gray };
  }
  const hueToRgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: hueToRgb(p, q, h + 1 / 3) * 255,
    g: hueToRgb(p, q, h) * 255,
    b: hueToRgb(p, q, h - 1 / 3) * 255
  };
}

function _boostHexColor(hex, { saturation = 0, lightness = 0 } = {}) {
  const rgb = _hexToRgb(hex);
  if (!rgb) return hex;
  const hsl = _rgbToHsl(rgb);
  hsl.s = Math.max(0, Math.min(1, hsl.s + saturation));
  hsl.l = Math.max(0, Math.min(1, hsl.l + lightness));
  return _rgbToHex(_hslToRgb(hsl));
}

function getHighContrastMode() {
  return localStorage.getItem("highContrastMode") === "true";
}

function _hexToRgba(hex, alpha) {
  const c = _hexToRgb(hex);
  return c ? `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})` : hex;
}

// Premium "Dark Mode": instead of swapping to a fixed dark theme, this darkens
// the user's CURRENTLY selected color theme — keeping its accent identity while
// turning every surface, border, and text token into a proper dark-friendly
// value. Because the theme tokens are applied as inline CSS variables (highest
// priority), darkening them here flips every variable-driven component at once,
// fixing the "light background + light text" gaps consistently.
function darkenTheme(theme) {
  // Already a dark theme (e.g. midnight, charcoal)? Leave it untouched.
  if (_hexLuminance(theme.light) < 0.22) return theme;

  const identity = theme.secondary;

  // Brighten the identity + accent so they stay legible on dark surfaces.
  let secondary = _boostHexColor(identity, { saturation: 0.10, lightness: 0.20 });
  if (_hexLuminance(secondary) < 0.32) secondary = _mixHex(secondary, "#ffffff", 0.38);

  let accent = _boostHexColor(theme.accent, { saturation: 0.08, lightness: 0.12 });
  if (_hexLuminance(accent) < 0.30) accent = _mixHex(accent, "#ffffff", 0.32);

  // Dark neutral bases, subtly tinted with the identity color for warmth.
  const tint = (base, amt) => _mixHex(base, identity, amt);

  return {
    ...theme,
    primary: tint("#1a1f29", 0.10),          // nav/header backgrounds
    light: tint("#0f131a", 0.06),            // page background
    secondary,
    accent,
    card: _hexToRgba(tint("#191e27", 0.07), 0.96),
    border: tint("#2b313c", 0.16),
    text: "#f1f4f9",
    muted: "#9aa6b5",
    // The brightened identity is what buttons use as their background; light
    // accents (cyan, sky, lime…) need dark text there, not the theme's white.
    buttonText: getReadableButtonTextColor(secondary)
  };
}

function enhanceThemeContrast(theme) {
  const darkTheme = _hexLuminance(theme.primary) < 0.28;
  const secondary = _boostHexColor(theme.secondary, {
    saturation: 0.24,
    lightness: darkTheme ? 0.14 : -0.13
  });
  const accent = _boostHexColor(theme.accent, {
    saturation: 0.24,
    lightness: darkTheme ? 0.12 : -0.05
  });
  const primary = _boostHexColor(theme.primary, {
    saturation: 0.08,
    lightness: darkTheme ? -0.04 : 0.025
  });
  const light = _boostHexColor(theme.light, {
    saturation: 0.06,
    lightness: darkTheme ? -0.03 : 0.02
  });
  return {
    ...theme,
    primary,
    light,
    secondary,
    accent,
    border: _mixHex(theme.border, secondary, darkTheme ? 0.52 : 0.42),
    muted: darkTheme ? _mixHex(theme.muted, "#ffffff", 0.18) : _boostHexColor(theme.muted, { saturation: 0.08, lightness: -0.09 })
  };
}

function applyAppTheme(themeName) {
  const baseTheme = APP_THEMES[themeName] || APP_THEMES.parchment;
  let theme = getHighContrastMode() ? enhanceThemeContrast(baseTheme) : baseTheme;
  const darkModeOn = localStorage.getItem("darkMode") === "true";
  if (darkModeOn) theme = darkenTheme(theme);
  const darkSurfaces = darkModeOn || _hexLuminance(baseTheme.light) < 0.22;
  // On a light page, a bright accent (Sky, Orange, Rose…) used as text or as a
  // button behind white text is too faint: deepen it just enough to read well.
  if (!darkSurfaces) {
    const contrast = (a, b) => { const x = _hexLuminance(a), y = _hexLuminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    let sec = theme.secondary, steps = 0;
    while (steps < 8 && Math.min(contrast(sec, theme.light), contrast(sec, "#ffffff")) < 4.5) { sec = _mixHex(sec, "#000000", 0.08); steps++; }
    if (sec !== theme.secondary) theme = { ...theme, secondary: sec, buttonText: getReadableButtonTextColor(sec) };
  }
  // On dark surfaces a very dark accent (Midnight, Charcoal, Obsidian…) would
  // put dark text and icons on a dark background: lift it so it stays readable.
  if (darkSurfaces && _hexLuminance(theme.secondary) < 0.25) {
    const lifted = _mixHex(theme.secondary, "#ffffff", 0.58);
    theme = { ...theme, secondary: lifted, buttonText: getReadableButtonTextColor(lifted) };
  }
  const solidThemeColor = value => {
    const match = String(value || "").match(/rgba?\(([^)]+)\)/i);
    if (!match) return value;
    return `rgb(${match[1].split(",").slice(0, 3).map(part => part.trim()).join(", ")})`;
  };

  document.documentElement.style.setProperty("--primary-color", theme.primary);
  document.documentElement.style.setProperty("--primary-light", theme.light);
  document.documentElement.style.setProperty("--secondary-color", theme.secondary);
  document.documentElement.style.setProperty("--accent-color", theme.accent);
  document.documentElement.style.setProperty("--card-color", theme.card);
  document.documentElement.style.setProperty("--card-solid-color", solidThemeColor(theme.card));
  document.documentElement.style.setProperty("--memorization-page-color", theme.light);
  document.documentElement.style.setProperty("--border-color", theme.border);
  document.documentElement.style.setProperty("--font-color", theme.text);
  document.documentElement.style.setProperty("--muted-color", theme.muted);
  document.documentElement.style.setProperty("--btn-text-color", theme.buttonText);

  document.body.classList.toggle("dark", darkSurfaces);
  document.documentElement.classList.toggle("is-dark", darkSurfaces);   // styles read this (cheaper than :has(body.dark))
  document.body.classList.toggle("high-contrast-theme", getHighContrastMode());
  applyMatchHomeThemeMode();

  document.querySelectorAll(".theme-preset").forEach(btn => {
    btn.classList.toggle("selected", btn.classList.contains(themeName));
  });
  updateHighContrastSettingsUI();
  applyHomeBackdrop(localStorage.getItem("homeBackdrop") || "none");
}

function setAppTheme(themeName) {
  localStorage.setItem("appTheme", themeName);
  localStorage.removeItem("primaryColor");
  localStorage.removeItem("secondaryColor");
  localStorage.removeItem("fontColor");

  applyAppTheme(themeName);
  syncUserData();
}

// ── App Styles (skins) ─────────────────────────────────────────────────────────
// A skin restyles the whole app — font, surfaces, icon shapes, textures — on top
// of the color-theme system. It works by stamping data-skin on <html>; style.css
// holds a token-override block per skin (with !important, so it beats the inline
// theme variables applyAppTheme writes). "classic" means no skin attribute at all,
// so the color themes behave exactly as before.
const APP_SKINS = ["classic", "notebook", "blueprint", "scroll", "chalkboard", "terminal", "candy", "fire", "nature"];

function applyAppSkin(skinName) {
  const skin = APP_SKINS.includes(skinName) ? skinName : "classic";
  if (skin === "classic") delete document.documentElement.dataset.skin;
  else document.documentElement.dataset.skin = skin;
  document.querySelectorAll(".skin-preset").forEach(btn => {
    btn.classList.toggle("selected", (btn.dataset.skin || "classic") === skin);
  });
}

function setAppSkin(skinName) {
  localStorage.setItem("appSkin", skinName);
  applyAppSkin(skinName);
  syncUserData();
}

function updateHighContrastSettingsUI() {
  const toggle = document.getElementById("highContrastToggle");
  if (toggle) toggle.checked = getHighContrastMode();
}

function toggleHighContrastMode() {
  const enabled = document.getElementById("highContrastToggle")?.checked === true;
  localStorage.setItem("highContrastMode", String(enabled));
  applyAppTheme(localStorage.getItem("appTheme") || "royal");
  syncUserData();
}

function getMatchHomeThemeMode() {
  return localStorage.getItem("matchHomeTheme") === "true";
}

function applyMatchHomeThemeMode() {
  document.body?.classList.toggle("home-theme-match", getMatchHomeThemeMode());
}

function updateMatchHomeThemeSettingsUI() {
  const toggle = document.getElementById("matchHomeThemeToggle");
  if (toggle) toggle.checked = getMatchHomeThemeMode();
}

function toggleMatchHomeTheme() {
  const enabled = document.getElementById("matchHomeThemeToggle")?.checked === true;
  localStorage.setItem("matchHomeTheme", String(enabled));
  applyMatchHomeThemeMode();
  syncUserData();
}

function getToolsMatchThemeColorMode() {
  return localStorage.getItem("toolsMatchThemeColor") === "true";
}

function applyToolsMatchThemeColorMode() {
  document.body?.classList.toggle("tools-theme-match", getToolsMatchThemeColorMode());
}

function updateToolsMatchThemeSettingsUI() {
  const toggle = document.getElementById("toolsMatchThemeToggle");
  if (toggle) toggle.checked = getToolsMatchThemeColorMode();
}

function toggleToolsMatchThemeColor() {
  const enabled = document.getElementById("toolsMatchThemeToggle")?.checked === true;
  localStorage.setItem("toolsMatchThemeColor", String(enabled));
  applyToolsMatchThemeColorMode();
  syncUserData();
}

const HOME_BACKDROPS = [
  "none",
  "mountains",
  "forest",
  "ocean",
  "desert",
  "clouds",
  "leaves",
  "waves",
  "abstract",
  "city",
  "night-sky",
  "ancient-scroll",
  "greek-columns",
  "garden",
  "sunrise"
];

function applyHomeBackdrop(backdropName = "none") {
  const safeName = HOME_BACKDROPS.includes(backdropName) ? backdropName : "none";
  const backdropClasses = HOME_BACKDROPS.map(name => `home-backdrop-${name}`);
  const pageBackdropClasses = HOME_BACKDROPS.map(name => `page-home-backdrop-${name}`);
  const imageUrl = safeName === "none" ? "" : `url("assets/home-backgrounds/${safeName}.jpg")`;
  const homeActive = document.getElementById("homeScreen")?.classList.contains("active");

  document.documentElement.classList.remove(...backdropClasses, ...pageBackdropClasses);
  document.body?.classList.remove(...backdropClasses, ...pageBackdropClasses);
  document.documentElement.style.removeProperty("--home-backdrop-image");
  document.body?.style.removeProperty("--home-backdrop-image");
  if (homeActive) {
    document.documentElement.classList.add(`page-home-backdrop-${safeName}`);
    document.documentElement.style.setProperty("--home-backdrop-image", imageUrl);
    document.body?.classList.add(`page-home-backdrop-${safeName}`);
    document.body?.style.setProperty("--home-backdrop-image", imageUrl);
  }
  _preloadHomeBackdrop(safeName);

  const home = document.getElementById("homeScreen");
  if (home) {
    home.classList.remove(...backdropClasses);
    home.classList.add(`home-backdrop-${safeName}`);
    // The Rhēma header picture shows only when no background picture is chosen.
    home.classList.toggle("home-hero-on", safeName === "none");
    if (typeof _applyHomeFitSnapshot === "function") _applyHomeFitSnapshot();
    home.style.setProperty("--home-backdrop-image", imageUrl);
  }
  document.querySelectorAll(".home-backdrop-option").forEach(btn => {
    btn.classList.toggle("selected", btn.classList.contains(`home-backdrop-${safeName}`));
  });
}

function _clearPageHomeBackdrop() {
  const pageBackdropClasses = HOME_BACKDROPS.map(name => `page-home-backdrop-${name}`);
  document.documentElement.classList.remove(...pageBackdropClasses);
  document.documentElement.style.removeProperty("--home-backdrop-image");
  document.body?.classList.remove(...pageBackdropClasses);
  document.body?.style.removeProperty("--home-backdrop-image");
}

function _preloadHomeBackdrop(backdropName = "none") {
  const safeName = HOME_BACKDROPS.includes(backdropName) ? backdropName : "none";
  if (safeName === "none") return;
  const src = `assets/home-backgrounds/${safeName}.jpg`;
  if (_homeBackdropPreload?.src?.includes(src)) return;
  _homeBackdropPreload = new Image();
  _homeBackdropPreload.decoding = "async";
  _homeBackdropPreload.src = src;
}

function setHomeBackdrop(backdropName) {
  const safeName = HOME_BACKDROPS.includes(backdropName) ? backdropName : "none";
  localStorage.setItem("homeBackdrop", safeName);
  applyHomeBackdrop(safeName);
  syncUserData();
}

function getReadableButtonTextColor(buttonColor) {
  const hex = buttonColor.replace("#", "");

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Pick whichever of white or dark ink has more contrast on this color
  // (a plain brightness cutoff chose white on mid-light blues).
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const vsWhite = 1.05 / (L + 0.05);
  const vsInk = (L + 0.05) / (0.0262 + 0.05);   // #1f2933
  return vsInk > vsWhite ? "#1f2933" : "#ffffff";
}



function toggleResetSection() {
  const el = document.getElementById("resetContent");
  el.classList.toggle("open");
}

function toggleTranslationResetSection() {
  const section = document.getElementById("translationResetContent");
  if (!section) return;

  section.classList.toggle("open");
}
function showInfoModal() {
  const modal = document.getElementById("infoModal");
  if (modal) modal.classList.add("open");
}

function hideInfoModal() {
  const modal = document.getElementById("infoModal");
  if (modal) modal.classList.remove("open");

  updateProfileAttention();
}

function closeInfoModal(event) {
  if (event.target.id === "infoModal") {
    hideInfoModal();
  }
}

function showLearnInfoModal() {
  const modal = document.getElementById("learnInfoModal");
  if (modal) modal.classList.add("open");
}

function hideLearnInfoModal() {
  const modal = document.getElementById("learnInfoModal");
  if (modal) modal.classList.remove("open");
}

function closeLearnInfoModal(event) {
  if (event.target.id === "learnInfoModal") {
    hideLearnInfoModal();
  }
}

function showBasicTrackInfoModal() {
  document.getElementById("basicTrackInfoModal")?.classList.add("open");
}

function hideBasicTrackInfoModal() {
  document.getElementById("basicTrackInfoModal")?.classList.remove("open");
}

function closeBasicTrackInfoModal(event) {
  if (event.target.id === "basicTrackInfoModal") hideBasicTrackInfoModal();
}

function showAdvancedTrackInfoModal() {
  document.getElementById("advancedTrackInfoModal")?.classList.add("open");
}

function hideAdvancedTrackInfoModal() {
  document.getElementById("advancedTrackInfoModal")?.classList.remove("open");
}

function closeAdvancedTrackInfoModal(event) {
  if (event.target.id === "advancedTrackInfoModal") hideAdvancedTrackInfoModal();
}

function showTranslateMenu() {
  hideBottomNav();
  buildChapterCheckboxes("translateChapterList", "translateChapter");
  showScreen("translateMenu");
}

function startTranslatePractice() {
  const selectedChapters = getSelectedChapters("translateChapter");

  if (selectedChapters.length === 0) {
    alert("Choose at least one chapter.");
    return;
  }

  translateSentences = PRACTICE_SENTENCES.filter(sentence =>
  selectedChapters.includes(sentence.chapter)
);

  if (translateSentences.length === 0) {
    alert("No practice sentences have been added for those chapters yet.");
    return;
  }

  translateSentences = shuffle(translateSentences);
  translateIndex = 0;

  showScreen("translateScreen");
  renderTranslateSentence();
}

function renderTranslateSentence() {
  currentSentence = translateSentences[translateIndex];

  document.getElementById("translateProgress").textContent =
    `${translateIndex + 1} / ${translateSentences.length}`;

  document.getElementById("translateGreek").textContent = currentSentence.greek;
  document.getElementById("translateInput").value = "";
  document.getElementById("translateInput").disabled = false;

  document.getElementById("translationReveal").classList.remove("open");
  document.getElementById("translationExplanation").classList.remove("open");
  document.getElementById("translationExplanation").innerHTML = "";

  document.getElementById("revealTranslateBtn").style.display = "block";

  translationGradedThisSentence = false;

const gradeButtons = document.getElementById("translationGradeButtons");
const gradeSaved = document.getElementById("translationGradeSaved");

if (gradeButtons) {
  gradeButtons.style.display = "grid";
  gradeButtons.querySelectorAll("button").forEach(btn => {
    btn.disabled = false;
  });
}

if (gradeSaved) {
  gradeSaved.textContent = "";
}
}

function revealTranslation() {
  const userAnswer = document.getElementById("translateInput").value.trim();

  document.getElementById("userTranslationText").textContent =
    userAnswer || "No answer typed.";

  document.getElementById("suggestedTranslationText").textContent =
    currentSentence.translation;

  document.getElementById("translateInput").disabled = true;
  document.getElementById("translationReveal").classList.add("open");
  document.getElementById("revealTranslateBtn").style.display = "none";
}

function gradeTranslation(result) {
  if (!currentSentence || translationGradedThisSentence) return;

  const id = currentSentence.id;

  if (!translationProgress[id]) {
    translationProgress[id] = {
      chapter: currentSentence.chapter,
      got: 0,
      almost: 0,
      missed: 0,
      attempts: 0
    };
  }

  translationProgress[id][result]++;
  translationProgress[id].attempts++;

  localStorage.setItem("translationProgress", JSON.stringify(translationProgress));

  translationGradedThisSentence = true;

  const gradeButtons = document.getElementById("translationGradeButtons");
  const gradeSaved = document.getElementById("translationGradeSaved");

  if (gradeButtons) {
    gradeButtons.querySelectorAll("button").forEach(btn => {
      btn.disabled = true;
    });
  }

  if (gradeSaved) {
    gradeSaved.textContent = "Saved!";
  }

  let xpAmount = 0;

  if (result === "got") xpAmount = 15;
  if (result === "almost") xpAmount = 8;
  if (result === "missed") xpAmount = 3;

  addXP(xpAmount, "Translation practice saved!", false);

  translationXPCount++;
  localStorage.setItem("translationXPCount", translationXPCount);

  if (translationXPCount % 5 === 0) {
    unlockAchievement("firstFiveTranslations");
    addXP(50, "You completed 5 translation practices!", true);
  }

  if (translationXPCount >= 25) unlockAchievement("translation25");
  if (translationXPCount >= 100) unlockAchievement("translation100");

  if (typeof syncUserData === "function") {
    syncUserData();
  }
}

function toggleTranslationExplanation() {
  const explanationBox = document.getElementById("translationExplanation");

  if (explanationBox.classList.contains("open")) {
    explanationBox.classList.remove("open");
    return;
  }

  const breakdownHtml = currentSentence.wordBreakdown
    .map(item => `
      <div class="breakdown-row">
        <strong>${item.greek}</strong>
        <span>${item.meaning}</span>
        <small>${item.note}</small>
      </div>
    `)
    .join("");

  explanationBox.innerHTML = `
    <h3>Why this translation works</h3>

    <div class="structure-pill">${currentSentence.structure}</div>

    <div class="word-breakdown">
      ${breakdownHtml}
    </div>

    <p>${currentSentence.explanation}</p>
  `;

  explanationBox.classList.add("open");
}

function nextTranslateSentence() {
  if (translateIndex < translateSentences.length - 1) {
    translateIndex++;
  } else {
    translateIndex = 0;
    translateSentences = shuffle(translateSentences);
  }

  renderTranslateSentence();
}

function showTranslateInfoModal() {
  const modal = document.getElementById("translateInfoModal");
  if (modal) modal.classList.add("open");
}

function hideTranslateInfoModal() {
  const modal = document.getElementById("translateInfoModal");
  if (modal) modal.classList.remove("open");
}

function closeTranslateInfoModal(event) {
  if (event.target.id === "translateInfoModal") {
    hideTranslateInfoModal();
  }
}
function toggleProgressSection(id, button) {
  const section = document.getElementById(id);
  if (!section) return;

  section.classList.toggle("open");

  if (button) {
    button.classList.toggle("open");
  }
}
function resetTranslationData() {
  const confirmReset = confirm(
    "Are you sure you want to reset all translation progress? This cannot be undone."
  );

  if (!confirmReset) return;

  localStorage.removeItem("translationProgress");
  translationProgress = {};

  const section = document.getElementById("translationResetContent");
  if (section) section.classList.remove("open");

  alert("Translation progress has been reset.");
}

function toggleLessonResetSection() {
  document.getElementById("lessonResetContent").classList.toggle("open");
}

function markWordAsKnown() {
  const currentWord = testWords[testIndex];
  testCorrect++;


  if (!currentWord) return;

  if (!knownWords.includes(currentWord.id)) {
    knownWords.push(currentWord.id);
    localStorage.setItem("knownWords", JSON.stringify(knownWords));
    // Push to the cloud so the change survives a reopen (otherwise the next
    // cloud sync overwrites local from stale data).
    if (typeof syncUserData === "function") syncUserData();
  }

  nextTestWord(); // skip it immediately
}
function updateKnownButton() {
  const currentWord = testWords[testIndex];
  const btn = document.getElementById("knownBtn");

  if (!btn || !currentWord) return;

  btn.textContent = knownWords.includes(currentWord.id)
    ? "Marked as Known ✓"
    : "I know this word";
}
function showKnownWordsModal() {
  const content = document.getElementById("knownWordsContent");

  if (knownWords.length === 0) {
    content.innerHTML = `
      <p>
        When you mark a word as <strong>I know this word</strong>, it will be removed
        from future tests so you can focus on words you still need to practice.
      </p>

      <p>
        Once you mark words as known, they will appear here.
      </p>
    `;
  } else {
    content.innerHTML = knownWords
      .map(id => VOCAB.find(word => word.id === id))
      .filter(Boolean)
      .map(word => `
        <div class="known-word-row">
          <div>
            <strong>${word.greek}</strong><br>
            <span>${word.meaning}</span>
          </div>

          <button class="known-remove-btn" onclick="removeKnownWord('${word.id}')">
            ×
          </button>
        </div>
      `)
      .join("");
  }

  document.getElementById("knownWordsModal").classList.add("open");
}

function removeKnownWord(wordId) {
  knownWords = knownWords.filter(id => String(id) !== String(wordId));
  localStorage.setItem("knownWords", JSON.stringify(knownWords));
  // Persist the deletion to the cloud — without this, reopening the app pulls the
  // old list back from Firestore and the removed word reappears.
  if (typeof syncUserData === "function") syncUserData();
  showKnownWordsModal();
}




const learnLessonTitles = {
  history: "NT Greek Overview",
  alphabet: "Greek Alphabet",
  pronunciation: "Pronunciation",
  nouns: "Noun System",
  cases: "Case Endings",
  prepositions: "Prepositions",
  adjectives: "Adjectives",
  pronouns: "Pronouns",
  conjunctions: "Conjunctions",
  howToRead: "How to Read Greek"
};

function toggleLearnSideMenu(event) {
  if (event) event.stopPropagation();

  const menu = document.getElementById("learnSideMenu");
  const overlay = document.getElementById("learnSideOverlay");

  menu.classList.toggle("open");
  overlay.classList.toggle("open");
}

function closeLearnSideMenu() {
  const menu = document.getElementById("learnSideMenu");
  const overlay = document.getElementById("learnSideOverlay");

  if (menu) menu.classList.remove("open");
  if (overlay) overlay.classList.remove("open");
}

function showLearnLesson(lesson) {
  const dashboard = document.getElementById("learnDashboard");

  if (dashboard) dashboard.style.display = "none";

  document.querySelectorAll(".learn-lesson").forEach(section => {
    section.classList.remove("active");
  });

  const lessonSection = document.getElementById(lesson + "Lesson");

  if (!lessonSection) {
    console.warn("Missing lesson section:", lesson + "Lesson");
    return;
  }

  lessonSection.classList.add("active");
  currentLearnLesson = lesson;

  updateLessonTopBar(lesson);
  _updateAppHeaderForScreen("newLearnMenu");

  restoreOpenedLessonBlocks(lessonSection, lesson);
  updateCompleteLessonButton(lesson);
  requestAnimationFrame(() => lessonSection.scrollTo?.(0, 0));

  closeLearnSideMenu();
}

function showNewLearnMenu() {
  hideBottomNav();
  const dismissed = localStorage.getItem("lessonModePromptDismissed") === "true";
  if (dismissed) {
    const savedMode = localStorage.getItem("lessonMode") || "basic";
    if (savedMode === "advanced") {
      showAdvancedLearnMenu();
    } else if (savedMode === "verbBasic") {
      if (typeof showBasicVerbsTrack === "function") showBasicVerbsTrack();
      else _openBasicLearnMenu();
    } else if (savedMode === "verbAdvanced") {
      if (typeof showAdvVerbsTrack === "function") showAdvVerbsTrack();
      else showAdvancedLearnMenu();
    } else {
      _openBasicLearnMenu();
    }
  } else {
    showLessonModeModal();
  }
}

function _openBasicLearnMenu() {
  hideBottomNav();
  showScreen("newLearnMenu");
  updateLessonMenuProgress();
  const overlay = document.getElementById("learnWelcomeOverlay");
  if (overlay && localStorage.getItem("hasSeenLearnWelcome") !== "true") {
    overlay.classList.add("open");
  }
}

function showAdvancedLearnMenu() {
  hideBottomNav();
  showScreen("advancedLearnMenu");
  updateLessonMenuProgress();
}

function showLessonModeModal() {
  document.getElementById("lessonModeModal")?.classList.add("open");
  setLessonModeSlide(currentLessonModeSlide || 0);
}

function hideLessonModeModal() {
  document.getElementById("lessonModeModal")?.classList.remove("open");
  const anyActive = document.querySelector('.screen.active');
  if (!anyActive || anyActive.id === 'homeScreen') {
    showNavPage('home');
  } else if (NAV_SCREENS.includes(anyActive.id)) {
    showBottomNav();
  }
}

function setLessonModeSlide(index) {
  const slides = Array.from(document.querySelectorAll(".lm-slide"));
  if (!slides.length) return;
  currentLessonModeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => slide.classList.toggle("active", i === currentLessonModeSlide));
  document.querySelectorAll(".lm-dot").forEach((dot, i) => dot.classList.toggle("active", i === currentLessonModeSlide));
  const label = document.getElementById("lessonModeSlideLabel");
  if (label) label.textContent = currentLessonModeSlide === 0 ? "Greek Foundations" : "Greek Verbs";
}

function moveLessonModeSlide(direction) {
  setLessonModeSlide((currentLessonModeSlide || 0) + direction);
}

function initLessonModeSwipe() {
  const slides = document.querySelector(".lm-slides");
  if (!slides || slides.dataset.swipeReady === "true") return;
  slides.dataset.swipeReady = "true";
  let startX = 0;
  slides.addEventListener("touchstart", (event) => {
    startX = event.touches?.[0]?.clientX || 0;
  }, { passive: true });
  slides.addEventListener("touchend", (event) => {
    const endX = event.changedTouches?.[0]?.clientX || 0;
    const delta = endX - startX;
    if (Math.abs(delta) < 42) return;
    moveLessonModeSlide(delta < 0 ? 1 : -1);
  }, { passive: true });
}

function selectLessonMode(mode) {
  const dontAsk = document.getElementById("lessonModeDontAsk")?.checked;
  localStorage.setItem("lessonMode", mode);
  if (dontAsk) {
    localStorage.setItem("lessonModePromptDismissed", "true");
  }
  hideLessonModeModal();
  if (mode === "advanced") {
    showAdvancedLearnMenu();
  } else if (mode === "verbBasic") {
    if (typeof showBasicVerbsTrack === "function") showBasicVerbsTrack();
  } else if (mode === "verbAdvanced") {
    if (typeof showAdvVerbsTrack === "function") showAdvVerbsTrack();
  } else {
    _openBasicLearnMenu();
  }
}

function getLessonMode() {
  return localStorage.getItem("lessonMode") || "basic";
}

function resetLessonModePrompt() {
  localStorage.removeItem("lessonModePromptDismissed");
  document.getElementById("lessonModeResetRow").style.display = "none";
  alert("Lesson prompt reset. You will be asked again next time you open Lessons.");
}

function updateLessonModeSettingsUI() {
  const mode = getLessonMode();
  const dismissed = localStorage.getItem("lessonModePromptDismissed") === "true";
  const label = document.getElementById("currentLessonModeLabel");
  const resetRow = document.getElementById("lessonModeResetRow");
  if (label) {
    const labelMap = {
      advanced: "Advanced Lessons",
      verbBasic: "Greek Verbs — Basic",
      verbAdvanced: "Greek Verbs — Advanced"
    };
    label.textContent = labelMap[mode] || "Basic Lessons";
    label.classList.toggle("lesson-mode-label-advanced",
      mode === "advanced" || mode === "verbAdvanced");
  }
  if (resetRow) resetRow.style.display = dismissed ? "flex" : "none";
}

function closeLearnWelcome() {
  localStorage.setItem("hasSeenLearnWelcome", "true");

  const overlay = document.getElementById("learnWelcomeOverlay");
  if (overlay) overlay.classList.remove("open");
}

function _localFlagSet(key) {
  const value = localStorage.getItem(key);
  return value === "1" || value === "true";
}

function _hasCompletedAppWelcomeCoach() {
  return _localFlagSet("appWelcomeCoachSeenV275");
}

function maybeShowHomeIntroModal() {
  if (localStorage.getItem("hasSeenHomeIntro") === "true") return;
  if (!_hasSignedInUser()) return;
  if (_welcomeCoachQueuedAfterAuth) return;
  if (document.getElementById("authModal")?.classList.contains("open")) return;
  const coachOverlay = document.getElementById("appCoachOverlay");
  if (coachOverlay && !coachOverlay.classList.contains("hidden")) return;
  if (!_hasCompletedAppWelcomeCoach()) return;

  localStorage.setItem("hasSeenHomeIntro", "true");
  showInfoModal();
}
function showLearnInfo() {
  const overlay = document.getElementById("learnWelcomeOverlay");
  if (overlay) {
    overlay.classList.add("open");
  }
}
function showLearnDashboard() {
  const dashboard = document.getElementById("learnDashboard");
  const title = document.getElementById("learnLessonTitle");
  const action = document.getElementById("learnTopAction");

  document.querySelectorAll(".learn-lesson").forEach(section => {
    section.classList.remove("active");
  });

  if (dashboard) dashboard.style.display = "block";

  currentLearnLesson = null;

  if (title) title.innerHTML = 'Lessons<small class="nav-subtitle">Track 1 — Basic</small>';

  if (action) {
    action.innerHTML = `<span class="material-symbols-outlined">info</span>`;
    action.title = "About this track";
    action.onclick = showBasicTrackInfoModal;
  }
  _updateAppHeaderForScreen("newLearnMenu");
}
function handleLearnBack() {
  if (typeof currentVerbBasicLesson !== "undefined" && currentVerbBasicLesson) {
    if (typeof showVerbBasicDashboard === "function") showVerbBasicDashboard();
  } else if (typeof currentVerbAdvLesson !== "undefined" && currentVerbAdvLesson) {
    if (typeof showVerbAdvDashboard === "function") showVerbAdvDashboard();
  } else if (currentLearnLesson) {
    showLearnDashboard();
  } else if (currentAdvLearnLesson) {
    showAdvancedLearnDashboard();
  } else {
    const prev = _prevNavPage || 'home';
    _prevNavPage = 'home';
    showNavPage(prev);
  }
}
