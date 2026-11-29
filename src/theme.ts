import type { TextStyle } from 'react-native';

/** 앱 전체 색상 토큰. 브랜드 색을 바꾸려면 여기만 수정하면 됩니다. */
export const colors = {
  primary: '#E8442E',
  primaryDark: '#C2331F',
  primarySoft: '#FDECE9',
  navy: '#1B2540',
  navySoft: '#2A3658',

  bg: '#F5F6F8',
  card: '#FFFFFF',
  border: '#E6E8EC',
  divider: '#EEF0F3',

  text: '#16181D',
  textSub: '#5B6170',
  textMuted: '#8B91A0',
  white: '#FFFFFF',

  success: '#1E9E6A',
  successSoft: '#E6F6EF',
  danger: '#E5484D',
  dangerSoft: '#FDEBEC',
  warning: '#D98A00',
  warningSoft: '#FFF4DE',
  info: '#2F5BD3',
  infoSoft: '#E9EFFD',
  kakao: '#FEE500',
  kakaoText: '#191919',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const shadow = {
  boxShadow: '0 4px 14px rgba(27, 37, 64, 0.06)',
} as const;

export const type = {
  display: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  h1: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.text },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, lineHeight: 23, color: colors.text },
  bodySub: { fontSize: 14, lineHeight: 21, color: colors.textSub },
  caption: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
} satisfies Record<string, TextStyle>;

export const CONTENT_MAX_WIDTH = 720;
