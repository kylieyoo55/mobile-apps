// Ultra-soft, easy-on-the-eyes Powder Cloud Sky palette (exact Momoring softness & warmth, in gentle pastel sky).
export const C = {
  bg: '#F7FAFD',        // Warm airy cloud-white with a whisper of sky
  bgTop: '#FCFDFE',     // Creamy white top
  bgBottom: '#EEF5FC',  // Delicate pastel morning-sky mist
  card: '#FFFFFF',
  ivory: '#FCFDFE',
  line: '#E8F0F7',
  lineSoft: '#F0F5FA',
  text: '#2E333A',      // Warm soft charcoal (easy on the eyes, never harsh black)
  sub: '#7B848E',
  muted: '#A3ACB6',
  // Luminous, gentle pastel powder-sky accents (same visual softness as Momoring's peach/coral)
  sky: '#84C1EE',       // Soft powder sky
  skyPastel: '#B8DDF8', // Airy baby sky
  skyDark: '#5A9FD6',   // Gentle legible sky blue (active tabs, labels, links)
  skySoft: '#EEF6FE',   // Whisper cloud-blue pill background
  skyBubble: '#E6F3FD', // Soft chat bubble tint
  // Momoring semantic slot parity
  accent: '#84C1EE',
  accentText: '#5A9FD6',
  accentSoft: '#EEF6FE',
  flatCta: '#84C1EE',
  ctaFrom: '#94CBF4',
  ctaTo: '#6EB3E8',
  headerFrom: '#B7DDF8',
  headerTo: '#8AC5F0',
  track: '#E8F1F8',
  green: '#45B874',
  greenBg: '#ECF9F1',
  greenLine: '#7DD39E',
  heart: '#F26B7A',
  orange: '#F4A950',
  dotOff: '#E1EAF2',
  shadow: '#9BBAD4',
};

export const R = { card: 20, chip: 10, btn: 28 };

export const shadow = {
  shadowColor: C.shadow,
  shadowOpacity: 0.09,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

export const examChip: Record<string, { bg: string; fg: string }> = {
  sky: { bg: '#EDF6FE', fg: '#5398D4' },
  indigo: { bg: '#EFF1FC', fg: '#6874C8' },
  teal: { bg: '#E7F7F4', fg: '#3E9A8E' },
  amber: { bg: '#FEF6E4', fg: '#C28D2E' },
  purple: { bg: '#F3EEFC', fg: '#8267C9' },
};
