import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * .env 에 아래 값을 넣으면 Supabase(회원·커뮤니티)가 켜집니다.
 *   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
 *   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
 * 값이 없으면 앱은 "체험 모드"로 동작합니다 (회원·게시글이 이 기기에만 저장).
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
// Supabase 대시보드 Connect 패널의 publishable key (sb_publishable_...). 예전 이름(anon key)도 받습니다.
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

/**
 * 카카오 로그인 버튼 표시 여부. Kakao Developers와 Supabase에 카카오 설정을 마친 뒤
 * .env 에 EXPO_PUBLIC_KAKAO_LOGIN=true 를 넣으면 보입니다. (기본: 이메일·비밀번호만)
 */
export const isKakaoLoginEnabled = isSupabaseConfigured && process.env.EXPO_PUBLIC_KAKAO_LOGIN === 'true';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, key!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Supabase/Postgres 오류 메시지를 사용자용 문구로 바꿉니다. */
export function friendlyError(error: unknown): string {
  const msg = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : String(error);
  if (msg.includes('BANNED_WORD')) return '사용할 수 없는 단어가 포함되어 있어요.';
  if (msg.includes('AUTH_REQUIRED')) return '로그인이 필요해요.';
  if (msg.includes('NICKNAME_TAKEN')) return '이미 사용 중인 닉네임이에요.';
  if (msg.includes('INVALID_NICKNAME')) return '닉네임은 한글·영문·숫자 2~12자로 정해주세요.';
  if (msg.includes('INVALID_INPUT')) return '입력한 내용을 다시 확인해주세요.';
  if (msg.includes('RATE_LIMITED')) return '너무 빠르게 작성하고 있어요. 잠시 후 다시 시도해주세요.';
  if (msg.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않아요.';
  if (msg.includes('User already registered')) return '이미 가입된 이메일이에요.';
  if (msg.includes('Email not confirmed')) return '메일함에서 이메일 인증을 먼저 완료해주세요.';
  if (msg.includes('Network request failed') || msg.includes('Failed to fetch')) return '네트워크 연결을 확인해주세요.';
  return msg || '알 수 없는 오류가 발생했어요.';
}
