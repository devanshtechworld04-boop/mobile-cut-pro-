export const ASPECT_RATIOS = [
  { id: 'original', label: 'Original', w: 9, h: 16 },
  { id: '9:16', label: '9:16', w: 9, h: 16 },
  { id: '16:9', label: '16:9', w: 16, h: 9 },
  { id: '1:1', label: '1:1', w: 1, h: 1 },
  { id: '4:5', label: '4:5', w: 4, h: 5 },
];

export const FONTS = [
  { id: 'Poppins', name: 'Poppins Bold', lang: 'English', sample: 'Mobile Cut Pro' },
  { id: 'Montserrat', name: 'Montserrat', lang: 'English', sample: 'REELS PRO' },
  { id: 'Bebas Neue', name: 'Bebas Neue', lang: 'English', sample: 'CINEMA' },
  { id: 'Playfair Display', name: 'Playfair', lang: 'English', sample: 'Classic' },
  { id: 'Noto Sans Telugu', name: 'Telugu Sans', lang: 'Telugu', sample: 'తెలుగు ఫాంట్' },
  { id: 'Ramabhadra', name: 'Ramabhadra', lang: 'Telugu', sample: 'సినిమా టెక్స్ట్' },
  { id: 'Mandali', name: 'Mandali', lang: 'Telugu', sample: 'ప్రో ఎడిటర్' },
  { id: 'Gidugu', name: 'Gidugu', lang: 'Telugu', sample: 'స్టైలిష్' },
  { id: 'Noto Sans Devanagari', name: 'Hindi Sans', lang: 'Hindi', sample: 'हिंदी टेक्स्ट' },
  { id: 'Hind', name: 'Hind', lang: 'Hindi', sample: 'रील्स प्रो' },
  { id: 'Teko', name: 'Teko', lang: 'Hindi', sample: 'सिनेमा' },
  { id: 'Noto Sans Tamil', name: 'Tamil Sans', lang: 'Tamil', sample: 'தமிழ்' },
  { id: 'Noto Sans Kannada', name: 'Kannada Sans', lang: 'Kannada', sample: 'ಕನ್ನಡ' },
  { id: 'Noto Sans Malayalam', name: 'Malayalam Sans', lang: 'Malayalam', sample: 'മലയാളം' },
  { id: 'Noto Sans Bengali', name: 'Bengali Sans', lang: 'Bengali', sample: 'বাংলা' },
  { id: 'Noto Sans Gujarati', name: 'Gujarati Sans', lang: 'Gujarati', sample: 'ગુજરાતી' },
  { id: 'Noto Sans Gurmukhi', name: 'Punjabi Sans', lang: 'Punjabi', sample: 'ਪੰਜਾਬੀ' },
  { id: 'Noto Sans Oriya', name: 'Odia Sans', lang: 'Odia', sample: 'ଓଡ଼ିଆ' },
  { id: 'Noto Nastaliq Urdu', name: 'Urdu Nastaliq', lang: 'Urdu', sample: 'اردو' },
];

export const FILTERS = [
  { id: 'none', name: 'Original', cat: 'Base', css: 'none', tint: null, vignette: 0 },
  { id: 'cinema_teal', name: 'Teal Orange', cat: 'Cinema', css: 'contrast(1.15) saturate(1.25)', tint: 'rgba(255,140,40,0.08)', vignette: 0.25 },
  { id: 'noir', name: 'Noir BW', cat: 'Mono', css: 'grayscale(1) contrast(1.3)', tint: null, vignette: 0.35 },
  { id: 'vintage_warm', name: 'Warm Film', cat: 'Retro', css: 'sepia(0.35) contrast(1.08)', tint: 'rgba(255,190,110,0.1)', vignette: 0.2 },
  { id: 'vivid_pop', name: 'Vivid Pop', cat: 'Social', css: 'saturate(1.45) contrast(1.12)', tint: null, vignette: 0.1 },
];

export const FX_EFFECTS = [
  { id: 'none', name: 'None', icon: '○' },
  { id: 'shake', name: 'Shake', icon: '〰' },
  { id: 'zoom_pulse', name: 'Zoom Pulse', icon: '◎' },
  { id: 'tilt_sway', name: 'Tilt Sway', icon: '⤢' },
  { id: 'flash_white', name: 'White Flash', icon: '⚡' },
  { id: 'flash_gold', name: 'Gold Flash', icon: '✦' },
  { id: 'strobe', name: 'Strobe', icon: '❖' },
  { id: 'vhs', name: 'VHS', icon: '📼' },
  { id: 'glitch', name: 'Glitch', icon: '▦' },
  { id: 'rgb_split', name: 'RGB Split', icon: '◐' },
  { id: 'letterbox', name: 'Letterbox', icon: '▬' },
  { id: 'sparkles', name: 'Sparkles', icon: '✨' },
  { id: 'yellow_dust', name: 'Gold Dust', icon: '❇' },
  { id: 'rain', name: 'Rain', icon: '🌧' },
  { id: 'snow', name: 'Snow', icon: '❄' },
  { id: 'neon_frame', name: 'Neon Frame', icon: '▢' },
  { id: 'rgb_border', name: 'RGB Border', icon: '▣' },
  { id: 'gold_frame', name: 'Gold Frame', icon: '▭' },
];

export const TRANSITIONS = [
  { id: 'none', name: 'None', icon: '—' },
  { id: 'fade', name: 'Cross Fade', icon: '◐' },
  { id: 'black_flash', name: 'Black Flash', icon: '■' },
  { id: 'white_flash', name: 'White Flash', icon: '□' },
  { id: 'gold_flash', name: 'Gold Flash', icon: '✦' },
  { id: 'slide_left', name: 'Slide Left', icon: '←' },
  { id: 'slide_right', name: 'Slide Right', icon: '→' },
  { id: 'push_left', name: 'Push Left', icon: '⇤' },
  { id: 'push_right', name: 'Push Right', icon: '⇥' },
  { id: 'whip_left', name: 'Whip Left', icon: '⇇' },
  { id: 'whip_right', name: 'Whip Right', icon: '⇉' },
];

export const FLOW_CURVES = [
  { id: 'normal', name: 'Normal', factor: () => 1 },
  { id: 'hero', name: 'Hero', factor: (p) => 0.5 + Math.sin(p * Math.PI) * 0.9 },
  { id: 'bullet', name: 'Bullet', factor: (p) => (p < 0.2 ? 0.3 : 1.4) },
  { id: 'jump_cut', name: 'Jump Cut', factor: (p) => (p > 0.45 && p < 0.55 ? 2.2 : 0.8) },
];

export const BG_STYLES = [
  { id: 'black', name: 'Black', type: 'solid', value: '#000000' },
  { id: 'blur', name: 'Blur Fill', type: 'blur', value: '#000000' },
  { id: 'gold_grad', name: 'Gold Dusk', type: 'gradient', value: ['#2b2100', '#0d0d0f'] },
  { id: 'neon_grad', name: 'Neon Night', type: 'gradient', value: ['#180b2e', '#09192b'] },
];

export const BORDER_STYLES = [
  { id: 'none', name: 'None', width: 0, color: 'transparent' },
  { id: 'gold', name: 'Gold', width: 10, color: '#FFD600' },
  { id: 'white', name: 'White', width: 8, color: '#FFFFFF' },
];

export const MAGNIFIER_STYLES = [
  { id: 'none', name: 'None', zoom: 1, shape: 'circle' },
  { id: 'circle_2x', name: 'Circle 2x', zoom: 2, shape: 'circle' },
  { id: 'rect_2x', name: 'Box 2x', zoom: 2, shape: 'rect' },
];

export const STOCK_BACKGROUNDS = [
  { id: 'stk_gold', name: 'Gold Studio', colors: ['#3a2b00', '#0d0d0f'] },
  { id: 'stk_crimson', name: 'Crimson Stage', colors: ['#3b0d14', '#0d0d0f'] },
  { id: 'stk_cyan', name: 'Cyan Pulse', colors: ['#082c3a', '#0d0d0f'] },
];
