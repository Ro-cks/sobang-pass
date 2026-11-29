import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';

/** iPhone에서만 보이는 Apple 공식 로그인 버튼 (App Store 가이드라인 4.8) */
export function AppleSignInButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAvailable);
  }, []);
  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={12}
      style={{ height: 52, width: '100%', opacity: disabled ? 0.45 : 1 }}
      onPress={disabled ? () => undefined : onPress}
    />
  );
}
