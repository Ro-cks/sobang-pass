import { useMemo } from 'react';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/services/auth';

import { createLocalCommunity } from './local';
import { createSupabaseCommunity } from './supabase';
import type { CommunityService } from './types';

export * from './types';

const supabaseCommunity = supabase ? createSupabaseCommunity(supabase) : null;

/** Supabase가 설정돼 있으면 서버, 아니면 체험 모드(기기 저장) 커뮤니티를 돌려줍니다. */
export function useCommunity(): CommunityService {
  const { user } = useAuth();
  return useMemo(() => supabaseCommunity ?? createLocalCommunity(user), [user]);
}
