# 출시 가이드 (App Store → Play Store)

Windows에서도 **EAS Build**가 클라우드에서 iOS 앱을 빌드하므로 Mac이 없어도 됩니다.
스토어 정책은 자주 바뀌니 제출 직전에 각 스토어의 최신 안내를 다시 확인하세요.

---

## 0. 첫 빌드 전에 꼭 바꿀 것

| 항목 | 위치 | 비고 |
| --- | --- | --- |
| 번들 ID / 패키지명 | `app.json` → `ios.bundleIdentifier`, `android.package` | 지금은 `com.sobangpass.app` 임시값. **스토어에 한 번 올리면 바꿀 수 없음** |
| 앱 아이콘 | `assets/images/icon.png` (1024×1024), `assets/expo.icon`, Android 아이콘 3종 | 지금은 Expo 기본 아이콘 |
| 스플래시 | `assets/images/splash-icon.png` | |
| 약관·개인정보처리방침 | `src/content/legal.ts`의 `[운영자]`, `[문의 이메일]`, `[시행일]` | 웹에도 같은 내용을 공개해 URL 준비 (노션 공개 페이지, GitHub Pages 등) |
| 샘플 콘텐츠 | `src/content/data/*.json` | 기출문제는 실제 문항이 들어 있음. 변형문제·개념카드·생활영어는 아직 샘플이므로 채운 뒤 제출 (샘플 위주면 "기능 부족"(Guideline 4.2)으로 반려될 수 있음) |

---

## 1. Supabase 운영 설정

1. [SETUP.md](SETUP.md)의 1~3단계(프로젝트·DB·이메일 로그인)를 진행합니다.
2. **Authentication → Providers → Email**: 이메일 인증(Confirm email)을 켜 두는 것을 권장합니다.
3. **신고 처리**: 신고는 `reports` 테이블에 쌓이고, 같은 글이 5번 신고되면 자동으로 숨겨집니다. App Store는 **24시간 안에 신고를 처리**하길 요구하므로 매일 확인하세요. 마이그레이션 파일 맨 아래에 조회 쿼리가 있습니다.
4. **금칙어**: `banned_words` 테이블에 단어를 추가하면 서버에서 바로 막힙니다. (앱 쪽 목록은 `src/lib/moderation.ts`)
5. **회원 탈퇴**: `delete_my_account()` 함수가 `auth.users`를 지웁니다. Supabase 정책 변경으로 권한 오류가 나면 Edge Function에서 `supabase.auth.admin.deleteUser()`를 호출하는 방식으로 바꾸세요.

---

## 2. 카카오·Apple 로그인

[SETUP.md](SETUP.md)의 4단계(카카오)와 5단계(Apple)를 따릅니다. 카카오처럼 외부 로그인을 제공하면 App Store는 Apple 로그인도 함께 요구합니다 (Guideline 4.8). 앱 코드는 이미 준비되어 있습니다.

제출 전에는 SETUP.md 아래쪽의 **출시 전 점검** 목록을 확인하세요.

---

## 3. 빌드와 테스트

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
```

`init`은 `app.json`에 EAS 프로젝트 ID를 추가합니다.

**휴대폰 테스트용 빌드** (알림·Apple 로그인까지 실제로 확인):

```powershell
npx eas-cli@latest build --platform android --profile preview
```

```powershell
npx eas-cli@latest build --platform ios --profile preview
```

- Android preview는 설치 가능한 APK가 나옵니다.
- iOS preview는 기기를 먼저 등록해야 합니다 (`npx eas-cli@latest device:create`). 또는 바로 production 빌드를 TestFlight로 보내 테스트합니다.

**환경변수**: `.env`는 빌드 서버에 올라가지 않습니다. EAS에 따로 등록하세요.

```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxxx.supabase.co" --environment production --visibility plaintext
```

```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_..." --environment production --visibility plaintext
```

(preview 빌드용으로 `--environment preview`도 같은 방법으로 등록)

---

## 4. App Store 제출

```powershell
npx eas-cli@latest build --platform ios --profile production
```

```powershell
npx eas-cli@latest submit --platform ios
```

### App Store Connect 입력 체크리스트

- [ ] 앱 이름 / 부제 / 설명 / 키워드 / 카테고리 (교육)
- [ ] 스크린샷: App Store Connect가 요구하는 iPhone 크기 (현재 6.9인치 또는 6.5인치)
- [ ] **개인정보처리방침 URL**, 지원 URL
- [ ] **앱 개인정보 보호(App Privacy)**: 이메일 주소, 사용자 ID, 사용자 콘텐츠(게시글·댓글) 수집. 사용자와 연결됨, 추적에는 사용 안 함
- [ ] **연령 등급 설문**: 사용자 생성 콘텐츠 항목에 '예'
- [ ] **심사용 로그인 정보**: 심사 메모에 테스트용 이메일 계정을 적어 커뮤니티를 확인할 수 있게 하기
- [ ] 수출 규정(암호화): `app.json`에 `ITSAppUsesNonExemptEncryption: false` 설정됨

### 심사 반려를 줄이기 위해 이미 들어 있는 것

| 가이드라인 | 구현 |
| --- | --- |
| 1.2 사용자 생성 콘텐츠 | 가입 시 약관(무관용 운영정책) 동의, 금칙어 필터, 글·댓글 신고, 사용자 차단, 신고 누적 자동 숨김, 문의 메일 |
| 4.8 로그인 | 카카오와 함께 Apple 로그인 제공 |
| 5.1.1(v) 계정 삭제 | MY → 회원 탈퇴 (서버 데이터 함께 삭제) |
| 5.1.1 로그인 강제 | ⚠️ 지금은 앱을 열면 로그인부터 해야 함. 계정 기능(커뮤니티) 없이도 쓸 수 있는 학습 기능까지 로그인을 요구하면 반려될 수 있으니, 제출 전에 "둘러보기" 같은 로그인 없는 진입로를 검토 |

---

## 5. Google Play 제출 (나중에)

1. Google Play Console 개발자 계정을 만듭니다 (1회 $25).
2. **개인 개발자 계정**은 프로덕션 출시 전에 비공개 테스트(최소 12명, 14일 이상)를 거쳐야 합니다. 일정에 미리 반영하세요.
3. 빌드:

```powershell
npx eas-cli@latest build --platform android --profile production
```

4. **첫 번째 .aab는 Play Console에 직접 업로드**해야 합니다. 그 다음부터는 서비스 계정 키를 등록해 `npx eas-cli@latest submit --platform android`로 제출할 수 있습니다.
5. Play Console 입력 항목:
   - [ ] 개인정보처리방침 URL
   - [ ] **데이터 보안(Data safety)** 양식: 이메일, 사용자 ID, 사용자 콘텐츠
   - [ ] **계정 삭제**: 앱 안의 탈퇴 경로 + **웹에서 삭제를 요청할 수 있는 URL** (문의 메일 안내 페이지라도 필요)
   - [ ] 콘텐츠 등급 설문 (사용자 간 소통·UGC 포함)
   - [ ] 타겟 연령층, 광고 포함 여부(없음)

---

## 6. 출시 후 업데이트

- **문항·개념·화면 수정**(JS만 바뀐 경우): `npx eas-cli@latest update` → 스토어 심사 없이 반영 (expo-updates 설치 필요: `npx expo install expo-updates` 후 `npx eas-cli@latest update:configure`)
- **네이티브 기능 추가**(새 라이브러리 등): 버전을 올려 다시 빌드·제출
