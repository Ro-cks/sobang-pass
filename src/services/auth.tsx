import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { makeId } from '@/lib/random';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { purgeLocalUserContent } from '@/services/community/local';

WebBrowser.maybeCompleteAuthSession();

export type AuthMode = 'supabase' | 'demo';

export interface AppUser {
  id: string;
  email: string | null;
  nickname: string;
  provider: string;
}

interface AuthContextValue {
  mode: AuthMode;
  ready: boolean;
  user: AppUser | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, nickname: string) => Promise<{ needsConfirmation: boolean }>;
  /** 사용자가 취소하면 false */
  signInWithKakao: () => Promise<boolean>;
  signInWithApple: () => Promise<boolean>;
  signInDemo: (nickname: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateNickname: (nickname: string) => Promise<void>;
  isNicknameAvailable: (nickname: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_USER_KEY = 'demo-user-v1';

async function fetchProfile(user: User): Promise<AppUser> {
  const { data } = await supabase!.from('profiles').select('nickname').eq('id', user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? null,
    nickname: data?.nickname ?? '수험생',
    provider: String(user.app_metadata?.provider ?? 'email'),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode: AuthMode = isSupabaseConfigured ? 'supabase' : 'demo';
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);

  useEffect(() => {
    if (!supabase) {
      AsyncStorage.getItem(DEMO_USER_KEY)
        .then((raw) => setUser(raw ? (JSON.parse(raw) as AppUser) : null))
        .finally(() => setReady(true));
      return;
    }
    const client = supabase;
    client.auth.getSession().then(async ({ data }) => {
      setUser(data.session ? await fetchProfile(data.session.user) : null);
      setReady(true);
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      // 콜백 안에서 바로 Supabase를 호출하면 교착될 수 있어 한 틱 미룹니다.
      setTimeout(async () => {
        setUser(session ? await fetchProfile(session.user) : null);
      }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    setUser(data.user ? await fetchProfile(data.user) : null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      ready,
      user,

      async signInWithEmail(email, password) {
        if (!supabase) throw new Error('Supabase가 설정되지 않았어요.');
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      },

      async signUpWithEmail(email, password, nickname) {
        if (!supabase) throw new Error('Supabase가 설정되지 않았어요.');
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { nickname: nickname.trim() } },
        });
        if (error) throw error;
        return { needsConfirmation: !data.session };
      },

      async signInWithKakao() {
        if (!supabase) throw new Error('Supabase가 설정되지 않았어요.');
        const redirectTo = Linking.createURL('auth/callback');
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'kakao',
          options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error) throw error;
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (result.type !== 'success') return false;
        const params = new URL(result.url).searchParams;
        const failure = params.get('error_description') ?? params.get('error');
        if (failure) throw new Error(failure);
        const code = params.get('code');
        if (!code) throw new Error('카카오 로그인 응답을 받지 못했어요.');
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) throw exchangeError;
        return true;
      },

      async signInWithApple() {
        if (!supabase) throw new Error('Supabase가 설정되지 않았어요.');
        if (Platform.OS !== 'ios') throw new Error('Apple 로그인은 iPhone에서만 지원돼요.');
        const Apple = await import('expo-apple-authentication');
        try {
          const credential = await Apple.signInAsync({
            requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
          });
          if (!credential.identityToken) throw new Error('Apple 인증 정보를 받지 못했어요.');
          const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
          if (error) throw error;
          return true;
        } catch (e) {
          if (e && typeof e === 'object' && 'code' in e && e.code === 'ERR_REQUEST_CANCELED') return false;
          throw e;
        }
      },

      async signInDemo(nickname) {
        const demo: AppUser = { id: `demo-${makeId()}`, email: null, nickname: nickname.trim(), provider: 'demo' };
        await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(demo));
        setUser(demo);
      },

      async signOut() {
        if (supabase) {
          await supabase.auth.signOut();
        } else {
          await AsyncStorage.removeItem(DEMO_USER_KEY);
        }
        setUser(null);
      },

      async deleteAccount() {
        if (supabase) {
          // 서버에서 계정과 작성한 글·댓글·좋아요·신고·차단 기록이 함께 삭제됩니다.
          const { error } = await supabase.rpc('delete_my_account');
          if (error) throw error;
          await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
        } else if (user) {
          await purgeLocalUserContent(user.id);
          await AsyncStorage.removeItem(DEMO_USER_KEY);
        }
        setUser(null);
      },

      async updateNickname(nickname) {
        if (supabase) {
          const { error } = await supabase.rpc('update_nickname', { p_nickname: nickname.trim() });
          if (error) throw error;
          await refresh();
        } else if (user) {
          const next = { ...user, nickname: nickname.trim() };
          await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(next));
          setUser(next);
        }
      },

      async isNicknameAvailable(nickname) {
        if (!supabase) return true;
        const { data, error } = await supabase.rpc('is_nickname_available', { p_nickname: nickname.trim() });
        if (error) throw error;
        return Boolean(data);
      },
    }),
    [mode, ready, user, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
