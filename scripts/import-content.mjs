#!/usr/bin/env node
/**
 * 문제·개념 데이터 관리 스크립트
 *
 * 1) 검사만:   npm run content:check
 * 2) CSV 가져오기:
 *    npm run content:import -- --subject fire-science --questions 문제.csv --concepts 개념.csv [--append]
 *
 *  - CSV 양식: content-templates/questions.csv, content-templates/concepts.csv (엑셀에서 열고 저장 가능, UTF-8)
 *  - 기본은 해당 과목의 문항/개념을 CSV 내용으로 "교체"합니다. --append 를 주면 기존 데이터 뒤에 추가합니다.
 *  - 가져온 뒤 자동으로 전체 검사를 실행합니다.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const DATA_DIR = resolve(import.meta.dirname, '..', 'src', 'content', 'data');
const SUBJECTS = ['fire-science', 'fire-law', 'admin-law', 'emergency', 'english'];

/* ───────── CSV 파서 (따옴표·쉼표·줄바꿈 지원) ───────── */
function parseCsv(text) {
  const src = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  row.push(field);
  if (row.some((v) => v.trim() !== '')) rows.push(row);
  const [header, ...body] = rows;
  const keys = header.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

const toQuestion = (r) => {
  const choices = [r.choice1, r.choice2, r.choice3, r.choice4, r.choice5].filter((c) => c);
  const q = {
    id: r.id,
    type: r.type === 'variant' ? 'variant' : 'past',
    chapter: r.chapter,
    stem: r.stem.replace(/\\n/g, '\n'),
    choices: choices.map((c) => c.replace(/\\n/g, '\n')),
    answer: Number(r.answer),
    explanation: r.explanation,
  };
  if (r.year) q.year = Number(r.year);
  if (r.exam) q.exam = r.exam;
  if (r.sourceId) q.sourceId = r.sourceId;
  if (r.source) q.source = r.source;
  return q;
};

const toConcept = (r) => {
  const c = {
    id: r.id,
    chapter: r.chapter,
    term: r.term,
    summary: r.summary,
    description: r.description,
    keyPoints: r.keyPoints
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean),
  };
  if (r.mnemonic) c.mnemonic = r.mnemonic;
  return c;
};

/* ───────── 검사 ───────── */
function check() {
  const errors = [];
  const warnings = [];
  const allIds = new Set();
  let qCount = 0;
  let cCount = 0;
  for (const file of readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'))) {
    const pack = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
    const where = (id) => `${file} › ${id}`;
    if (!SUBJECTS.includes(pack.subjectId)) errors.push(`${file}: 알 수 없는 subjectId "${pack.subjectId}"`);
    const qIds = new Set(pack.questions.map((q) => q.id));
    for (const q of pack.questions) {
      qCount++;
      if (allIds.has(q.id)) errors.push(`${where(q.id)}: id 중복`);
      allIds.add(q.id);
      for (const key of ['id', 'chapter', 'stem', 'explanation']) if (!q[key]) errors.push(`${where(q.id)}: ${key} 비어 있음`);
      if (!Array.isArray(q.choices) || q.choices.length < 2) errors.push(`${where(q.id)}: 보기가 2개 미만`);
      if (!Number.isInteger(q.answer) || q.answer < 1 || q.answer > (q.choices?.length ?? 0))
        errors.push(`${where(q.id)}: 정답 번호(${q.answer})가 보기 범위를 벗어남`);
      if (q.type === 'variant' && q.sourceId && !qIds.has(q.sourceId)) warnings.push(`${where(q.id)}: 원본 기출 ${q.sourceId} 없음`);
      if (q.type === 'past' && !q.year) warnings.push(`${where(q.id)}: 기출인데 연도가 없음`);
      if (q.type === 'past' && !q.sample && !q.source) warnings.push(`${where(q.id)}: 실제 기출인데 출처(source)가 없음`);
    }
    for (const c of pack.concepts) {
      cCount++;
      if (allIds.has(c.id)) errors.push(`${where(c.id)}: id 중복`);
      allIds.add(c.id);
      for (const key of ['id', 'chapter', 'term', 'summary', 'description']) if (!c[key]) errors.push(`${where(c.id)}: ${key} 비어 있음`);
      if (!Array.isArray(c.keyPoints) || !c.keyPoints.length) warnings.push(`${where(c.id)}: 핵심 포인트 없음`);
      const bare = c.term.replace(/\(.*?\)/g, '').trim();
      if (bare && c.description.includes(bare)) warnings.push(`${where(c.id)}: 설명에 개념 이름("${bare}")이 들어 있어 퀴즈 정답이 드러남`);
    }
    if (pack.concepts.length > 0 && pack.concepts.length < 4) warnings.push(`${file}: 개념이 4개 미만이면 퀴즈 보기를 다른 과목에서 가져옵니다`);
  }
  const reviewIds = [];
  for (const file of readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'))) {
    const pack = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
    for (const q of pack.questions) if (q.needsReview) reviewIds.push(q.id);
  }
  if (reviewIds.length) console.log(`📝 해설 검수 필요 ${reviewIds.length}문항: ${reviewIds.join(', ')}`);
  for (const w of warnings) console.warn(`⚠️  ${w}`);
  for (const e of errors) console.error(`❌ ${e}`);
  console.log(`\n문항 ${qCount}개, 개념 ${cCount}개 검사 · 오류 ${errors.length} · 경고 ${warnings.length}`);
  return errors.length === 0;
}

/* ───────── 실행 ───────── */
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

if (args.includes('--check') || args.length === 0) {
  process.exit(check() ? 0 : 1);
}

const subject = opt('subject');
if (!SUBJECTS.includes(subject)) {
  console.error(`--subject 는 ${SUBJECTS.join(', ')} 중 하나여야 해요.`);
  process.exit(1);
}
const file = join(DATA_DIR, `${subject}.json`);
const pack = JSON.parse(readFileSync(file, 'utf8'));
const append = args.includes('--append');

const qPath = opt('questions');
if (qPath) {
  const rows = parseCsv(readFileSync(resolve(qPath), 'utf8')).map(toQuestion);
  pack.questions = append ? [...pack.questions, ...rows] : rows;
  console.log(`문항 ${rows.length}개 ${append ? '추가' : '교체'}`);
}
const cPath = opt('concepts');
if (cPath) {
  const rows = parseCsv(readFileSync(resolve(cPath), 'utf8')).map(toConcept);
  pack.concepts = append ? [...pack.concepts, ...rows] : rows;
  console.log(`개념 ${rows.length}개 ${append ? '추가' : '교체'}`);
}
writeFileSync(file, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
console.log(`저장: ${file}\n`);
process.exit(check() ? 0 : 1);
