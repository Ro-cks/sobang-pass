/**
 * 게시글·댓글 금칙어 1차 필터 (앱스토어 UGC 가이드라인 1.2 대응).
 * 서버(Supabase)의 banned_words 테이블에서도 한 번 더 검사합니다.
 * 운영하면서 목록을 늘려가세요.
 */
const BANNED_WORDS = ['시발', '씨발', 'ㅅㅂ', '병신', 'ㅂㅅ', '개새끼', '좆', '지랄', '썅'];

const normalize = (text: string) => text.replace(/[\s.\-_*~!@#$%^&()]/g, '').toLowerCase();

export function findBannedWord(text: string): string | null {
  const t = normalize(text);
  return BANNED_WORDS.find((w) => t.includes(w)) ?? null;
}

export const REPORT_REASONS = [
  '욕설·비하·혐오 표현',
  '스팸·광고·홍보',
  '음란물·선정적인 내용',
  '개인정보 노출',
  '허위 정보',
  '기타',
] as const;

export const NICKNAME_RULE = /^[가-힣a-zA-Z0-9_]{2,12}$/;
