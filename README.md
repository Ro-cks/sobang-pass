# 소방합격노트

소방공무원 시험 준비생을 위한 학습 앱입니다. iOS와 Android를 코드 하나로 만듭니다.

## 기능

| 영역 | 내용 |
| --- | --- |
| 시작 | 로그인 → 지원 분야(공채·경채) → 공부 과목 선택. MY에서 언제든 변경 |
| 기출문제 | 과목·연도·단원별 풀이, 즉시 채점과 해설, 즐겨찾기(★), 문제별 틀린 횟수 표시 |
| 변형문제 | 기출을 바꾼 문항 (원본 기출과 연결) |
| 개념카드 | 한 페이지 요약 카드 넘기기, 개념 이름 가리기, "외웠어요" 체크, 안 외운 것만 보기, 즐겨찾기 |
| 개념 퀴즈 | 개념 설명을 보고 4지선다로 맞히기, 개념별 틀린 횟수 기록, 틀린 개념·즐겨찾기 개념만 다시 풀기 |
| 복습 노트 | 틀린 문제·틀린 개념을 많이 틀린 순서로 모아 보기, 즐겨찾기 모아 보기 |
| 모의고사 | 과목·문항 수 선택, 제한시간 타이머, 답안지(OMR), 과목별 점수·과락 표시, 오답 다시 풀기 |
| 오늘의 개념 퀴즈 | 매일 정한 시간에 개념 설명을 알림으로 보내고, 무엇에 대한 설명인지 4지선다로 맞히기, 연속 기록 |
| 커뮤니티 | 자유·질문답변·고민상담(기본 익명)·정보공유 게시판, 댓글, 공감, 검색, 신고, 차단 |
| 회원 | 체험 모드는 닉네임만으로 시작. Supabase 연결 시 이메일·비밀번호 (카카오·Apple은 선택) |
| 기타 | 시험일 D-day, 오답노트, 학습 통계 |

학습 기록(풀이·틀린 횟수·오답·즐겨찾기·모의고사)은 로그인 방식과 상관없이 기기에 저장됩니다. 회원·커뮤니티 데이터만 서버(Supabase)에 저장됩니다.

## 기술 스택

- **Expo SDK 58 (React Native 0.88) + TypeScript**: iOS·Android 공용 코드
- **Expo Router**: 파일 기반 화면 이동 (`src/app`)
- **Zustand + AsyncStorage**: 학습 기록과 설정을 기기에 저장
- **expo-notifications**: 매일 퀴즈 알림 (서버 없는 로컬 예약 알림)
- **Supabase**: 회원 인증(카카오·Apple·이메일), Postgres DB, 보안 규칙(RLS)
- **EAS Build / Submit**: 클라우드에서 빌드하고 스토어에 제출 (**Windows에서도 Mac 없이 iOS 출시 가능**)

## 바로 실행해 보기 (Windows)

```powershell
npm install
npx expo start
```

- 휴대폰에 **Expo Go** 앱을 설치하고 터미널의 QR 코드를 찍으면 바로 실행됩니다. (iPhone은 카메라 앱으로 찍기)
- 브라우저 미리보기: `npx expo start --web` (알림·Apple 로그인은 웹에서 동작하지 않습니다)
- `.env`가 없으면 **체험 모드**로 동작합니다. 닉네임만 입력하면 커뮤니티를 써볼 수 있고, 글은 그 기기에만 저장됩니다.

## 웹 버전 배포 (Expo Hosting)

앱스토어 없이 아이폰·안드로이드 브라우저에서 쓸 수 있는 웹 버전입니다. 주소: https://sobang-pass.expo.app
Safari에서 열고 공유 버튼 → "홈 화면에 추가"를 하면 앱처럼 쓸 수 있습니다. (퀴즈 알림은 웹에서 오지 않습니다)

수정한 내용을 다시 올릴 때:

```powershell
npx expo export --platform web
```

```powershell
npx eas-cli@latest deploy --prod
```

- `.env`가 있으면 그 값이 웹 버전에 들어갑니다. 없으면 체험 모드(기록이 각자 브라우저에만 저장)로 동작합니다.
- 배포 기록은 [Expo 대시보드](https://expo.dev/accounts/wjdgusdn120/projects/sobang-pass/hosting/deployments)에서 볼 수 있습니다.

## Supabase 연결 (회원·커뮤니티)

자세한 절차는 [docs/SETUP.md](docs/SETUP.md)에 있습니다. 요약하면 다음과 같습니다.

1. [supabase.com](https://supabase.com)에서 프로젝트를 만듭니다. (리전: Northeast Asia (Seoul))
2. 대시보드 **SQL Editor**에 [supabase/migrations/20261129000000_init.sql](supabase/migrations/20261129000000_init.sql) 전체를 붙여넣고 실행합니다.
3. `.env.example`을 `.env`로 복사하고 `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 채웁니다. (대시보드 **Connect → Mobile → Expo React Native**에 나오는 값)
4. **Authentication → URL Configuration → Redirect URLs**에 `sobangpass://auth/callback`을 추가합니다. (Expo Go로 테스트할 때는 `exp://**`도 추가)
5. 카카오·Apple 로그인은 [docs/SETUP.md](docs/SETUP.md)의 4·5단계를 따릅니다.

## 문제·개념 데이터 넣기

- 데이터 위치: `src/content/data/<과목>.json`
  - 소방학개론·소방관계법규·행정법총론·응급처치학개론에는 2021~2026년 실제 기출문제가 들어 있고, 문항마다 출처가 표시됩니다.
  - 변형문제, 개념카드, 생활영어는 아직 **샘플**이며 화면에 "샘플" 표시가 붙습니다.
- 엑셀로 작성: [content-templates/questions.csv](content-templates/questions.csv), [content-templates/concepts.csv](content-templates/concepts.csv) 양식을 복사해서 채운 뒤 UTF-8 CSV로 저장
- 가져오기:

```powershell
npm run content:import -- --subject fire-science --questions 내문제.csv --concepts 내개념.csv
```

- 검사만: `npm run content:check` (정답 번호 범위, id 중복, 퀴즈 설명에 정답 단어가 들어간 경우 등을 알려줍니다)
- 과목 id: `fire-science`(소방학개론), `fire-law`(소방관계법규), `admin-law`(행정법총론), `emergency`(응급처치학개론), `english`(생활영어)
- 개념의 `description`은 퀴즈 문제로 쓰이므로 **개념 이름을 넣지 않고** 써야 합니다.
- 앱 출시 후에는 `eas update`로 스토어 심사 없이 문항만 업데이트할 수 있습니다.

## 폴더 구조

```
src/
  app/                 화면 (Expo Router)
    (tabs)/            홈 · 학습 · 모의고사 · 커뮤니티 · MY
    practice.tsx       문제 풀이 (기출/변형/오답/북마크/랜덤)
    concepts/          개념카드
    daily-quiz.tsx     오늘의 개념 퀴즈
    exam/              모의고사 진행·결과
    community/         글 상세·글쓰기
    auth/              로그인·회원가입
    settings/          알림·시험일·닉네임·차단 관리
  content/             과목·문항·개념 데이터, 약관 문구
  components/          공용 UI
  lib/                 알림, 날짜, 금칙어, Supabase 클라이언트
  services/            로그인, 커뮤니티 (Supabase / 체험 모드)
  stores/              학습 기록·설정·모의고사 상태
supabase/migrations/   DB 스키마와 보안 규칙
scripts/               CSV → JSON 문항 가져오기
docs/RELEASE.md        앱스토어·플레이스토어 출시 체크리스트
```

## 개발 명령어

```powershell
npm run typecheck   # 타입 검사
npm run lint        # 린트
npx expo-doctor     # 설정·의존성 점검
```
