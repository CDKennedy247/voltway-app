// Voltway light theme. Brand colours (black, blood red, silver) are accents on a white base.
// Text colours meet WCAG AA on both bg and surface (contrast ratios noted).
export const colours = {
  // brand
  black: '#0A0A0A',
  bloodRed: '#8A0303', // 11.6:1 on white
  bloodRedBright: '#B3121B', // 6.6:1 on white, 5.9:1 on surface
  silver: '#C0C0C0', // decorative only, never for text
  // light UI
  bg: '#FFFFFF',
  surface: '#F4F4F4',
  surfaceRaised: '#ECECEC',
  border: '#D6D6D6',
  text: '#0A0A0A', // 19.4:1
  textBody: '#3A3A3A', // 11.3:1
  textMuted: '#636363', // 6.0:1 on white, 5.5:1 on surface
  onBrand: '#FFFFFF', // text on blood red / black
  success: '#1D7A33', // 5.4:1 on white
};

export const type = {
  display: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.5, color: colours.text },
  title: { fontSize: 22, fontWeight: '700' as const, color: colours.text },
  heading: { fontSize: 16, fontWeight: '700' as const, color: colours.text, letterSpacing: 0.3 },
  body: { fontSize: 15, color: colours.textBody, lineHeight: 21 },
  caption: { fontSize: 12, color: colours.textMuted, letterSpacing: 0.4 },
  label: { fontSize: 11, fontWeight: '700' as const, color: colours.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' as const },
};
