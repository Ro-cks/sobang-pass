import type { Subject, SubjectId } from './types';

/**
 * 과목 목록. 과목을 추가하려면
 * 1) SubjectId 타입에 id를 추가하고
 * 2) 여기에 과목 정보를 넣고
 * 3) src/content/data/<id>.json 을 만들어 src/content/index.ts 에 등록하세요.
 */
export const SUBJECTS: Subject[] = [
  {
    id: 'fire-science',
    name: '소방학개론',
    shortName: '학개론',
    description: '연소·화재·소화 이론과 소방조직',
    color: '#E8552E',
    softColor: '#FDEEE8',
    icon: 'flame',
  },
  {
    id: 'fire-law',
    name: '소방관계법규',
    shortName: '법규',
    description: '소방기본법·화재예방법·소방시설법·위험물법 (공채·경채)',
    color: '#2F5BD3',
    softColor: '#E9EFFD',
    icon: 'document-text',
  },
  {
    id: 'admin-law',
    name: '행정법총론',
    shortName: '행정법',
    description: '행정법 일반원리·행정작용·행정구제 (공채)',
    color: '#7048E8',
    softColor: '#F0EBFE',
    icon: 'library',
  },
  {
    id: 'emergency',
    name: '응급처치학개론',
    shortName: '응급처치',
    description: '응급의료체계·환자평가·응급처치 (경채 구급)',
    color: '#0C8599',
    softColor: '#E3F6F9',
    icon: 'medkit',
  },
  {
    id: 'english',
    name: '생활영어',
    shortName: '영어',
    description: '경력경쟁채용 생활영어 회화·관용표현',
    color: '#1E9E6A',
    softColor: '#E6F6EF',
    icon: 'chatbubbles',
  },
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s])) as Record<SubjectId, Subject>;

export function getSubject(id: string | undefined): Subject | undefined {
  return id ? SUBJECT_MAP[id as SubjectId] : undefined;
}

export function isSubjectId(id: unknown): id is SubjectId {
  return typeof id === 'string' && id in SUBJECT_MAP;
}
