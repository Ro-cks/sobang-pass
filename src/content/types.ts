import type { IconName } from '@/components/ui';

export type SubjectId = 'fire-science' | 'fire-law' | 'admin-law' | 'emergency' | 'english';

/** 지원 분야: 공개경쟁채용(공채) / 경력경쟁채용(경채) */
export type ExamTrack = 'public' | 'career';

export interface ExamTrackInfo {
  id: ExamTrack;
  name: string;
  fullName: string;
  description: string;
  icon: IconName;
  /** 이 분야를 고르면 미리 선택해 두는 과목 */
  recommended: SubjectId[];
}

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  softColor: string;
  icon: IconName;
}

/** past = 기출문제, variant = 기출을 바탕으로 만든 변형문제 */
export type QuestionType = 'past' | 'variant';

export interface Question {
  id: string;
  subjectId: SubjectId;
  type: QuestionType;
  /** 출제 연도 (기출) */
  year?: number;
  /** 시험명. 예) "공채", "경채". 샘플 문항은 "샘플" */
  exam?: string;
  chapter: string;
  stem: string;
  choices: string[];
  /** 정답 번호 (1부터 시작) */
  answer: number;
  explanation: string;
  /** 변형문제의 원본 기출 id */
  sourceId?: string;
  /** 출처 표시 (공공누리 조건). 예) "소방청, 2025년 소방공무원 공채 필기시험 (공공누리 제1유형)" */
  source?: string;
  /** 해설을 전문가가 한 번 더 확인해야 하는 문항 */
  needsReview?: boolean;
  /** 앱 구조 확인용 샘플 문항 여부. 실제 문항으로 교체 후 false 또는 삭제 */
  sample?: boolean;
}

export interface Concept {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  /** 개념 이름 (퀴즈 정답) */
  term: string;
  /** 한 줄 요약 */
  summary: string;
  /** 개념 이름을 빼고 쓴 설명. 매일 퀴즈 알림의 문제로 쓰입니다. */
  description: string;
  keyPoints: string[];
  mnemonic?: string;
  sample?: boolean;
}

/** src/content/data/*.json 파일 형식 */
export interface ContentPack {
  subjectId: SubjectId;
  /** 단원 표시 순서. 없거나 빠진 단원은 문항·개념에 처음 나온 순서로 뒤에 붙습니다. */
  chapters?: string[];
  questions: Omit<Question, 'subjectId'>[];
  concepts: Omit<Concept, 'subjectId'>[];
}
