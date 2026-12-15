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

  it('filters by subtopic and rejects an unknown topic rather than silently returning unrelated questions', () => {
    const session = generateQuizSession({ level: 'SMP', subject: 'Matematika', topic: 'Pecahan', count: 5, rng: seeded(28) });
    expect(session.questions.every((question) => question.topic === 'Pecahan')).toBe(true);

    const linear = generateQuizSession({ level: 'SMP', subject: 'Matematika', topic: 'Persamaan Linear', count: 1, difficulty: 'medium', rng: seeded(902) });
    expect(linear.questions).toHaveLength(1);
    expect(linear.questions[0].topic).toBe('Persamaan linear');
    expect(linear.questions[0].question).toMatch(/Tentukan nilai x/u);
    expect(linear.questions[0].options[linear.questions[0].answer]).toMatch(/^x = \d+$/u);
    expect(linear.questions[0].explanation).toMatch(/Bagi dengan/u);
    expect(() => generateQuizSession({ level: 'SMP', subject: 'Matematika', topic: 'materi yang tidak ada', count: 5 })).toThrow(expect.objectContaining({ code: 'unknown-topic' }));
  });

  it('builds practice questions from pasted notes without falling back to an unrelated math question', () => {
    const material = 'Fotosintesis mengubah energi cahaya menjadi energi kimia. Klorofil membantu tumbuhan menangkap cahaya matahari. Proses ini menghasilkan glukosa yang digunakan tumbuhan untuk tumbuh.';
    const session = generateQuizSession({ level: 'SMP', subject: 'IPA', topic: 'Fotosintesis', material, count: 5, locale: 'id', rng: seeded(80) });

    expect(session).toMatchObject({ subject: 'IPA', topic: 'Fotosintesis', source: 'material', requestedCount: 5, count: 5 });
    expect(session.questions.every((question) => question.topic === 'Fotosintesis')).toBe(true);
    expect(session.questions.every((question) => question.question.includes('materi yang kamu masukkan'))).toBe(true);
    expect(session.questions.some((question) => question.question.includes('fotosintesis') || question.question.includes('Fotosintesis'))).toBe(true);
    expect(session.questions.every((question) => material.includes(question.options[question.answer]))).toBe(true);
    expect(session.questions.every((question) => material.includes(question.explanation.split('“')[1]?.split('”')[0] || ''))).toBe(true);
    expect(session.questions.some((question) => /\d+\s*[+×÷−-]/u.test(question.question))).toBe(false);
    expect(() => generateQuizSession({ level: 'SMP', subject: 'IPA', material: 'Fotosintesis adalah proses.', count: 5 })).toThrow(expect.objectContaining({ code: 'insufficient-material' }));
  });

  it('keeps UTBK practice attached to the selected subtest bank', () => {
    for (const subtest of getQuizSubjects('UTBK')) {
      const question = generateQuizSession({ level: 'UTBK', subject: subtest, count: 1, rng: seeded(subtest.length) }).questions[0];
      expect(question.subject).toBe(subtest);
      expect(question.level).toBe('UTBK');
      expect(getQuizBankMetadata('UTBK', subtest).familyIds).toContain(question.familyId);
    }
  });

  it('keeps one answer and explanation available with a mixed-level session and clamps unsafe counts', () => {
    const session = generateQuizSession({ level: 'UTBK', subject: 'all', count: 500, difficulty: 'mixed', rng: seeded(902) });
    expect(session.questions).toHaveLength(20);
    expect(new Set(session.questions.map((item) => item.id)).size).toBe(20);
    expect(session.questions.every((item) => item.options[item.answer] && item.explanation)).toBe(true);
  });
});
