import { MAX_STUDY_TEXT_LENGTH, splitStudySentences } from './summary.js';

const STOP_WORDS = {
  id: 'ada adalah agar akan atau bagi bahwa belum bisa dalam dari dan dengan dia di ia ini itu juga jika karena ke kepada kita kurang lebih maka mereka namun oleh pada sebagai saat saja sangat sudah saya setelah sehingga semua tanpa tentang untuk yang menjadi merupakan disebut sebagai dapat membantu digunakan termasuk tersebut proses maka setiap suatu beberapa terhadap hasil dilakukan terjadi perubahan mengubah menghasilkan digunakan diperlukan sesuai hingga dari pada'.split(/\s+/u),
  en: 'a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its may me might more most must my of on or our ours she should so than that the their theirs them then there these they this those through to too under up us was we were what when where which who why will with would you your yours becomes become called such use used using includes including process result results'.split(/\s+/u),
  ms: 'ada adalah agar akan atau bagi bahawa belum boleh dalam dari dan dengan dia di ia ini itu juga jika kerana ke kepada kita kurang lebih maka mereka namun oleh pada sebagai saat sahaja sangat sudah saya selepas sehingga semua tanpa tentang untuk yang menjadi merupakan disebut dapat membantu digunakan termasuk tersebut proses setiap suatu beberapa'.split(/\s+/u),
  ja: 'これ それ あれ この その あの ここ そこ あそこ こちら どこ だれ なに 何 何か 何も いつ どれ どちら ため とき こと もの ところ よう です ます する した して いる ある ない から まで より など そして しかし また ために に は が を と で も の へ や'.split(/\s+/u),
  ar: 'في من على إلى عن أن إن كان كانت يكون تكون هذا هذه ذلك تلك هو هي هم هن ما ماذا كيف متى أين الذي التي الذين كما مع أو و ثم لا لم لن قد كل بعض بين بعد قبل عند حتى إذا لأن لكن'.split(/\s+/u),
  ko: '이 그 저 것 수 등 및 과 와 은 는 가 을 를 에 에서 로 으로 의 도 만 에게 한 하는 하다 있다 없다 그리고 또는 하지만 그러나 또한 위해 때문에 대한 때 더 가장'.split(/\s+/u),
};
const STOP_WORD_SETS = Object.fromEntries(Object.entries(STOP_WORDS).map(([locale, words]) => [locale, new Set(words)]));
const PROMPT_COPY = {
  id: 'Lengkapi kalimat dari materi yang kamu masukkan: “{sentence}”',
  en: 'Complete the sentence from your notes: “{sentence}”',
  ja: '入力した教材に基づいて、文を完成させましょう：「{sentence}」',
  ar: 'أكمل الجملة استنادًا إلى مادتك: «{sentence}»',
  ms: 'Lengkapkan ayat daripada nota yang anda masukkan: “{sentence}”',
  ko: '입력한 학습 자료에 따라 문장을 완성하세요: “{sentence}”',
};
const EXPLANATION_COPY = {
  id: 'Jawaban diambil langsung dari kalimat pada materi yang kamu masukkan: “{sentence}”',
  en: 'The answer comes directly from this sentence in your notes: “{sentence}”',
  ja: '答えは入力した教材のこの文にあります：「{sentence}」',
  ar: 'الإجابة مأخوذة مباشرة من هذه الجملة في مادتك: «{sentence}»',
  ms: 'Jawapan diambil terus daripada ayat ini dalam nota anda: “{sentence}”',
  ko: '정답은 입력한 자료의 다음 문장에서 직접 가져왔습니다: “{sentence}”',
};

const clean = (value) => String(value ?? '').replace(/\s+/gu, ' ').trim();
const normalize = (value, locale) => clean(value).normalize('NFKC').toLocaleLowerCase(locale);

function contentLanguage(locale) {
  return String(locale || 'id').toLowerCase().split('-')[0];
}

function wordSegments(text, locale) {
  if (typeof Intl.Segmenter === 'function') {
    try {
      const segmenter = new Intl.Segmenter(locale || 'id', { granularity: 'word' });
      return [...segmenter.segment(text)]
        .filter((item) => item.isWordLike)
        .map((item) => ({ text: item.segment, index: item.index }));
    } catch {
      // Use the Unicode word matcher on browsers without the requested locale.
    }
  }
  return [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({ text: match[0], index: match.index ?? 0 }));
}

function hashText(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function shuffle(items, rng) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const value = Number(rng());
    const target = Math.floor((Number.isFinite(value) ? Math.min(0.999999999, Math.max(0, value)) : Math.random()) * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

/**
 * Build transparent, extractive cloze questions from a learner's own notes.
 * No source text is sent anywhere; only a short hash is used for question IDs.
 */
export function generateMaterialQuestions({ material, topic = '', level = 'SMP', subject = 'all', count = 5, difficulty = 'mixed', locale = 'id', rng = Math.random } = {}) {
  const requestedCount = Math.min(20, Math.max(1, Math.floor(Number(count) || 5)));
  const cleanMaterial = String(material ?? '').replace(/\u0000/gu, '').trim();
  if (cleanMaterial.length > MAX_STUDY_TEXT_LENGTH) {
    throw Object.assign(new Error('Study material is too long.'), { code: 'material-too-long' });
  }
  const localeCode = contentLanguage(locale);
  const sentenceLocale = locale || 'id';
  const stopWords = STOP_WORD_SETS[localeCode] || STOP_WORD_SETS.id;
  const sentences = cleanMaterial
    .split(/\n+/u)
    .flatMap((line) => splitStudySentences(line, sentenceLocale))
    .map(clean)
    .filter((sentence) => sentence.length >= 18 && sentence.length <= 600);

  const tokensBySentence = sentences.map((sentence) => wordSegments(sentence, sentenceLocale)
    .filter(({ text }) => {
      const token = normalize(text, sentenceLocale);
      return [...token].length >= 3 && /\p{L}/u.test(token) && !stopWords.has(token);
    }));
  const allTerms = new Map();
  tokensBySentence.flat().forEach(({ text }) => {
    const key = normalize(text, sentenceLocale);
    if (!allTerms.has(key)) allTerms.set(key, text);
  });
  if (allTerms.size < 4) {
    throw Object.assign(new Error('Add a little more study material with at least four useful terms.'), { code: 'insufficient-material' });
  }

  const label = clean(topic) || (localeCode === 'en' ? 'My study notes' : localeCode === 'ja' ? '学習メモ' : localeCode === 'ar' ? 'ملاحظاتي الدراسية' : localeCode === 'ko' ? '학습 노트' : localeCode === 'ms' ? 'Nota pembelajaran' : 'Materi belajar');
  const optionsTerms = [...allTerms.entries()];
  const candidates = [];
  sentences.forEach((sentence, sentenceIndex) => {
    const unique = new Map();
    tokensBySentence[sentenceIndex].forEach(({ text, index }) => {
      const key = normalize(text, sentenceLocale);
      if (!unique.has(key)) unique.set(key, { text, index, key });
    });
    const terms = [...unique.values()]
      .sort((left, right) => right.text.length - left.text.length || left.index - right.index);

    for (const target of terms) {
      const distractors = optionsTerms
        .filter(([key]) => key !== target.key)
        .map(([key, text]) => ({ key, text, distance: Math.abs([...text].length - [...target.text].length) }))
        .sort((left, right) => left.distance - right.distance || left.key.localeCompare(right.key))
        .slice(0, 3)
        .map(({ text }) => text);
      if (distractors.length < 3) continue;
      const maskedSentence = `${sentence.slice(0, target.index)}_____${sentence.slice(target.index + target.text.length)}`;
      if (maskedSentence === sentence) continue;
      const prompt = (PROMPT_COPY[localeCode] || PROMPT_COPY.id).replace('{sentence}', maskedSentence);
      const explanation = (EXPLANATION_COPY[localeCode] || EXPLANATION_COPY.id).replace('{sentence}', sentence);
      const choices = shuffle([target.text, ...distractors], rng);
      if (new Set(choices.map((choice) => normalize(choice, sentenceLocale))).size !== 4) continue;
      const question = `${level}|${subject}|${label}|${sentenceIndex}|${target.key}|${cleanMaterial}`;
      const id = `q-${String(level).toLowerCase()}-${String(subject).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}-notes-${hashText(question)}`;
      candidates.push({
        id,
        familyId: 'learner-notes-cloze',
        level,
        subject,
        topic: label,
        difficulty: difficulty === 'mixed' ? 'medium' : difficulty,
        question: prompt,
        options: choices,
        answer: choices.findIndex((choice) => normalize(choice, sentenceLocale) === target.key),
        explanation,
      });
    }
  });

  const uniqueCandidates = [...new Map(candidates.map((question) => [question.id, question])).values()];
  if (!uniqueCandidates.length) {
    throw Object.assign(new Error('Add more complete sentences and distinct terms to create questions.'), { code: 'insufficient-material' });
  }
  return uniqueCandidates.slice(0, requestedCount);
}
