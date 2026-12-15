import { describe, expect, it } from 'vitest';
import { generateQuizSession, getQuizBankMetadata, getQuizSubjects, QUESTION_BANK } from './quizGenerator.js';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('dynamic quiz question bank', () => {
  it('contains structured subtopics and multiple generator families for every requested learner level', () => {
    expect(Object.keys(QUESTION_BANK).sort()).toEqual(['Mahasiswa', 'SD', 'SMA', 'SMP', 'UTBK'].sort());
    for (const [level, subjects] of Object.entries(QUESTION_BANK)) {
      expect(Object.keys(subjects).length, level).toBeGreaterThan(0);
      for (const [subject, metadata] of Object.entries(subjects)) {
        expect(metadata.subtopics.length, `${level}: ${subject}`).toBeGreaterThanOrEqual(2);
        expect(metadata.familyIds.length, `${level}: ${subject}`).toBeGreaterThanOrEqual(2);
        expect(metadata.dynamicVariants).toBe(true);
      }
    }
    expect(getQuizSubjects('SD')).toContain('Matematika');
    expect(getQuizSubjects('UTBK')).toContain('Penalaran Umum');
    expect(getQuizSubjects('Mahasiswa').length).toBeGreaterThan(25);
    expect(getQuizBankMetadata('SMP', 'IPA').subtopics).toContain('Ekosistem dan lingkungan');
    expect(getQuizBankMetadata('SMP', 'IPS').subtopics.length).toBeGreaterThanOrEqual(8);
  });

  it('generates valid questions for every bank subject, with a single indexed correct answer', () => {
    let seed = 400;
    for (const [level, subjects] of Object.entries(QUESTION_BANK)) {
      for (const subject of Object.keys(subjects)) {
        const session = generateQuizSession({ level, subject, count: 1, difficulty: 'medium', rng: seeded(seed++) });
        const question = session.questions[0];
        expect(question.question.trim(), `${level}: ${subject}`).toBeTruthy();
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options).size).toBe(4);
        expect(Number.isInteger(question.answer)).toBe(true);
        expect(question.options[question.answer].trim()).toBeTruthy();
        expect(question.explanation.trim()).toBeTruthy();
      }
    }
  });

  it('creates new parameterized questions across sessions and excludes completed question IDs', () => {
    const first = generateQuizSession({ level: 'SMA', subject: 'Matematika', count: 12, difficulty: 'mixed', rng: seeded(12) });
    const second = generateQuizSession({ level: 'SMA', subject: 'Matematika', count: 12, difficulty: 'mixed', history: first.questions.map((item) => item.id), rng: seeded(781) });
    const firstIds = new Set(first.questions.map((item) => item.id));
    expect(firstIds.size).toBe(12);
    expect(second.questions.map((item) => item.id).some((id) => firstIds.has(id))).toBe(false);
    expect(second.questions.map((item) => item.question)).not.toEqual(first.questions.map((item) => item.question));
    expect(first.questions.some((item) => /\d/u.test(item.question))).toBe(true);
  });

  it('adapts factual prompts to school level and selects different item bands for easy and hard practice', () => {
    const elementary = generateQuizSession({ level: 'SD', subject: 'Bahasa Indonesia', count: 1, difficulty: 'easy', rng: () => 0.25 }).questions[0];
    const highSchool = generateQuizSession({ level: 'SMA', subject: 'Bahasa Indonesia', count: 1, difficulty: 'easy', rng: () => 0.25 }).questions[0];
    expect(elementary.question).toMatch(/sekolah dasar/u);
    expect(highSchool.question).toMatch(/sekolah menengah atas/u);
    expect(elementary.question).not.toBe(highSchool.question);

    const easy = generateQuizSession({ level: 'SMP', subject: 'Bahasa Indonesia', topic: 'Kosakata', count: 1, difficulty: 'easy', rng: () => 0.25 }).questions[0];
    const hard = generateQuizSession({ level: 'SMP', subject: 'Bahasa Indonesia', topic: 'Kosakata', count: 1, difficulty: 'hard', rng: () => 0.25 }).questions[0];
    expect(easy.difficulty).toBe('easy');
    expect(hard.difficulty).toBe('hard');
    expect(easy.question).not.toBe(hard.question);
  });

  it('filters by subtopic and rejects an unknown topic rather than returning empty questions', () => {
    const session = generateQuizSession({ level: 'SMP', subject: 'Matematika', topic: 'Pecahan', count: 5, rng: seeded(28) });
    expect(session.questions.every((question) => question.topic === 'Pecahan')).toBe(true);
    expect(() => generateQuizSession({ level: 'SMP', subject: 'Matematika', topic: 'materi yang tidak ada', count: 5 })).toThrow(expect.objectContaining({ code: 'unknown-topic' }));
  });

  it('keeps one answer and explanation available with a mixed-level session and clamps unsafe counts', () => {
    const session = generateQuizSession({ level: 'UTBK', subject: 'all', count: 500, difficulty: 'mixed', rng: seeded(902) });
    expect(session.questions).toHaveLength(20);
    expect(new Set(session.questions.map((item) => item.id)).size).toBe(20);
    expect(session.questions.every((item) => item.options[item.answer] && item.explanation)).toBe(true);
  });
});
