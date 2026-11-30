import { Redirect } from 'expo-router';

/**
 * 카카오 로그인 후 돌아오는 주소(sobangpass://auth/callback).
 * 실제 처리는 services/auth.tsx 의 openAuthSessionAsync 결과에서 하고,
 * Android에서 딥링크로 이 화면이 열리면 MY 탭으로 보냅니다.
 */
export default function AuthCallback() {
  return <Redirect href="/my" />;
}
