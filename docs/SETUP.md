# 로그인·Supabase 설정 가이드

회원가입, 로그인, 커뮤니티를 실제 서버에 연결하는 절차입니다.
`.env`가 없으면 앱은 **체험 모드**로 동작하므로, 이 설정 없이도 학습 기능은 모두 쓸 수 있습니다.

## Supabase가 꼭 필요한가요?

| | 체험 모드 (Supabase 없음) | Supabase 연결 |
| --- | --- | --- |
| 로그인 | 닉네임만 입력 | 이메일·비밀번호 (카카오·Apple은 선택) |
| 공부 기록 (풀이·틀린 횟수·즐겨찾기) | 그 기기(브라우저)에 저장 | **똑같이 기기에 저장** (서버로 옮겨지지 않음) |
| 커뮤니티 글 | 내 기기에서만 보임 | 모든 사용자가 같이 봄 |
| 다른 기기에서 같은 계정 | 안 됨 | 계정은 같지만 공부 기록은 기기마다 따로 |
| 비용·준비 | 없음 | Supabase 무료 요금제, 아래 1~3단계 (약 20분) |

- **혼자 또는 친구 한두 명이 공부용으로만 쓰면 체험 모드로 충분합니다.**
- 커뮤니티로 서로 글을 주고받고 싶을 때, 또는 스토어에 출시할 때 Supabase를 연결하세요.
- 웹 버전(아이폰 Safari)은 **"홈 화면에 추가"로 설치해 쓰는 것**을 권장합니다. Safari 탭으로만 쓰면 오래(약 7일 이상) 열지 않았을 때 브라우저가 저장 데이터를 지울 수 있습니다.

> 대시보드 메뉴 이름은 Supabase·카카오·Apple이 자주 바꿉니다. 화면이 이 문서와 다르면 각 서비스의 최신 안내를 함께 확인하세요.

| 순서 | 할 일 | 필요한 것 |
| --- | --- | --- |
| 1 | Supabase 프로젝트 만들기, DB 만들기 | Supabase 계정 (무료) |
| 2 | 앱에 URL·키 연결 (`.env`) | |
| 3 | 이메일 로그인 확인 | |
| 4 | 카카오 로그인 | Kakao Developers 계정 |
| 5 | Apple 로그인 | Apple Developer Program (연 $99) |
| 6 | 빌드용 환경변수 등록 | Expo 계정 |

---

## 1. Supabase 프로젝트와 DB

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다. 리전은 **Northeast Asia (Seoul)** 을 고릅니다.
2. 대시보드 **SQL Editor**를 열고 [supabase/migrations/20261129000000_init.sql](../supabase/migrations/20261129000000_init.sql) 전체를 붙여넣어 실행합니다.
   - 회원 프로필, 게시글·댓글·좋아요, 신고, 차단, 금칙어 테이블과 보안 규칙(RLS)이 한 번에 만들어집니다.
   - 앱은 테이블에 직접 쓰지 않고, 이 파일에 들어 있는 함수(RPC)로만 글을 쓰고 지웁니다.
3. **Table Editor**에 `profiles`, `posts`, `comments` 등이 보이면 성공입니다.

## 2. 앱에 연결하기 (`.env`)

1. 대시보드 위쪽의 **Connect** 버튼 → **Mobile → Expo React Native**를 고릅니다.
2. 화면에 나오는 Project URL과 publishable key(`sb_publishable_…`)를 복사합니다.
3. 프로젝트 폴더의 `.env.example`을 `.env`로 복사하고 값을 넣습니다.

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

- 예전 방식의 anon 키(`eyJ…`)도 같은 자리에 넣으면 동작합니다.
- **secret 키(`sb_secret_…`)나 service_role 키는 절대 넣지 마세요.** `EXPO_PUBLIC_`으로 시작하는 값은 앱 안에 그대로 들어가 누구나 볼 수 있습니다.
- `.env`는 `.gitignore`에 들어 있어 깃허브에 올라가지 않습니다.

4. **Authentication → URL Configuration → Redirect URLs**에 다음 주소를 추가합니다.
   - `sobangpass://auth/callback` — 실제 앱용 (`app.json`의 `scheme`이 `sobangpass`)
   - `exp://**` — Expo Go로 개발할 때만 씁니다. **출시 전에 지우세요.**
5. 개발 서버를 다시 시작합니다. `.env`는 서버를 시작할 때만 읽습니다.

```powershell
npx expo start --clear
```

## 3. 이메일 로그인

1. **Authentication → Sign In / Providers → Email**이 켜져 있는지 확인합니다 (기본값 ON).
2. **Confirm email**(가입 시 메일 인증)을 정합니다.
   - **친구 몇 명만 쓸 때 (간단하게):** 끄면 가입하자마자 바로 로그인됩니다. 메일 발송 한도도 신경 쓸 필요가 없습니다.
   - **출시할 때:** 켜 두세요. 가입 후 받은 메일의 링크를 눌러야 로그인할 수 있습니다. Supabase 기본 메일 발송은 시간당 보낼 수 있는 양이 적으니 **Authentication → Emails → SMTP Settings**에서 자체 메일 서버(SMTP)를 연결하세요.
3. 앱 로그인 화면에서 "처음이라면 회원가입"으로 가입해 보고, **Authentication → Users**에 사용자가 생기는지 확인합니다.
   - 가입하면 `profiles` 테이블에 닉네임이 자동으로 만들어집니다.
   - Supabase는 아이디(username) 로그인을 따로 지원하지 않아서, 이 앱은 이메일을 아이디처럼 씁니다.

## 4. 카카오 로그인 (선택)

카카오 로그인 버튼은 기본으로 숨겨져 있습니다. 아래 설정을 마친 뒤 `.env`에 `EXPO_PUBLIC_KAKAO_LOGIN=true`를 넣어야 보입니다. (빌드·웹 배포용 EAS 환경변수에도 같은 값을 등록)

**Kakao Developers 쪽**

1. [Kakao Developers](https://developers.kakao.com)에서 **앱 만들기**를 합니다.
2. **앱 설정 → 앱 → 플랫폼 키**의 **REST API 키**를 복사합니다. 이것이 Supabase의 Client ID입니다.
3. 같은 REST API 키 화면에서 두 가지를 설정합니다.
   - **카카오 로그인 Client Secret**을 만들고 **활성화**합니다.
   - **Redirect URI**에 `https://<프로젝트ref>.supabase.co/auth/v1/callback`을 넣습니다. 이 주소는 Supabase의 Kakao 설정 화면에도 그대로 나옵니다.
4. **제품 설정 → 카카오 로그인 → 일반**에서 사용 설정을 **ON**으로 바꿉니다.
5. **동의항목**에서 닉네임 등을 설정합니다.
   - 이메일(`account_email`)은 **비즈 앱으로 전환**해야 받을 수 있습니다.
   - 이메일 없이 쓰려면 아래 Supabase 설정에서 **Allow users without an email**을 켭니다.

**Supabase 쪽**

6. **Authentication → Sign In / Providers → Kakao**에서 Kakao Enabled를 켜고 Client ID(REST API 키)와 Client Secret을 넣은 뒤 저장합니다.

**앱 쪽**

7. `.env`에 `EXPO_PUBLIC_KAKAO_LOGIN=true`를 넣고 개발 서버를 다시 시작합니다 (`npx expo start --clear`).

**동작 확인**

- 앱에서 "카카오로 계속하기"를 누르면 브라우저 창이 열리고, 로그인 후 앱으로 돌아옵니다.
- 앱으로 돌아오지 않으면 2단계의 Redirect URLs(`sobangpass://auth/callback`, Expo Go라면 `exp://**`)를 다시 확인하세요.
- "KOE006" 오류는 카카오에 등록한 Redirect URI가 Supabase 주소와 다를 때 납니다.

## 5. Apple 로그인 (iPhone)

카카오처럼 외부 계정 로그인을 제공하면 App Store는 Apple 로그인 같은 개인정보 보호 로그인도 함께 요구합니다 (심사 가이드라인 4.8). 앱 코드는 이미 준비되어 있습니다.

1. **Apple Developer Program**에 가입합니다 (연 $99).
2. `app.json`에 `usesAppleSignIn: true`가 들어 있어, EAS로 빌드할 때 App ID `com.sobangpass.app`에 **Sign in with Apple** 기능이 자동으로 켜집니다.
3. Supabase **Authentication → Sign In / Providers → Apple**을 켜고 **Client IDs**에 `com.sobangpass.app`을 넣습니다.
   - Expo Go에서 시험하려면 `host.exp.Exponent`도 쉼표로 이어서 추가합니다.
4. 이 앱은 앱 안에서 바로 하는 **네이티브 로그인**만 쓰므로 Services ID, Secret Key(.p8)는 필요 없습니다. 6개월마다 키를 갱신할 필요도 없습니다.
5. Apple은 사용자 이름을 **첫 로그인 때만** 보내 줍니다. 이 앱은 닉네임을 따로 정하므로 문제없습니다.

- Apple 로그인 버튼은 **iPhone에서만** 보입니다. 웹 미리보기와 Android에서는 나오지 않습니다.
- 번들 ID를 바꾸면 Supabase의 Client IDs도 같이 바꿔야 합니다.

## 6. 빌드 서버에 환경변수 등록 (EAS)

`.env`는 EAS 빌드 서버로 올라가지 않습니다. 같은 값을 EAS에 따로 등록합니다.

```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxxx.supabase.co" --environment production --visibility plaintext
```

```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_..." --environment production --visibility plaintext
```

테스트용 preview 빌드도 쓰면 `--environment preview`로 한 번 더 등록합니다.

---

## 출시 전 점검

- [ ] Redirect URLs에서 `exp://**` 삭제
- [ ] Confirm email 켜기, 자체 SMTP 연결 (친구 테스트 때 꺼 두었다면 다시 켜기)
- [ ] 카카오 앱의 **앱 아이콘·이름** 등록 (로그인 동의 화면에 표시됨)
- [ ] Apple Client IDs에서 `host.exp.Exponent` 삭제
- [ ] 심사용 테스트 이메일 계정 만들기 (App Store 심사 메모에 적을 계정)
- [ ] 신고 처리 방법 확인 → [RELEASE.md](RELEASE.md)의 "Supabase 운영 설정"

## 자주 막히는 곳

| 증상 | 확인할 것 |
| --- | --- |
| 앱이 계속 체험 모드로 열림 | `.env` 파일 이름과 키 이름, `npx expo start --clear`로 다시 시작했는지 |
| 로그인 후 앱으로 돌아오지 않음 | Supabase Redirect URLs에 `sobangpass://auth/callback`(Expo Go는 `exp://**`)이 있는지 |
| 카카오 KOE006 | 카카오 Redirect URI가 `https://<프로젝트ref>.supabase.co/auth/v1/callback`과 정확히 같은지 |
| 카카오 로그인 후 "email" 관련 오류 | 비즈 앱 전환 또는 Supabase의 Allow users without an email |
| Apple 로그인 "Unacceptable audience" 오류 | Supabase Apple Client IDs에 번들 ID(Expo Go는 `host.exp.Exponent`)가 있는지 |
| 글쓰기 시 권한 오류 | SQL Editor에서 마이그레이션 파일 전체를 실행했는지 |
