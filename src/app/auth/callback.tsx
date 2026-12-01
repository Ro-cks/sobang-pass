import { Redirect } from 'expo-router';

/**
 * 카카오 로그인 후 돌아오는 주소(sobangpass://auth/callback).
 * 실제 처리는 services/auth.tsx 의 openAuthSessionAsync 결과에서 하고,
 * Android에서 딥링크로 이 화면이 열리면 홈으로 보냅니다.
 * (로그인 전이거나 과목을 아직 고르지 않았으면 루트 레이아웃이 알맞은 화면으로 다시 보냅니다)
 */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
