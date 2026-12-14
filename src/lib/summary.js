export const MAX_STUDY_TEXT_LENGTH = 80_000;
export const MAX_STUDY_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 80;

const STOP_WORDS = {
  id: 'ada adalah agar akan atau bagi bahwa belum bisa dalam dari dan dengan dia di ia ini itu juga jika karena ke kepada kita kurang lebih maka mereka namun oleh pada sebagai saat saja sangat sudah saya setelah sehingga semua tanpa tentang untuk yang',
  en: 'a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its may me might more most must my of on or our ours she should so than that the their theirs them then there these they this those through to too under up us was we were what when where which who why will with would you your yours',
  ja: 'これ それ あれ この その あの ここ そこ あそこ こちら どこ だれ なに なん 何 何か 何も いつ どれ どちら ため とき こと もの ところ よう です ます する した して いる ある ない から まで より など そして しかし また ために に は が を と で も の へ や',
  ar: 'في من على إلى عن أن إن كان كانت يكون تكون هذا هذه ذلك تلك هو هي هم هن ما ماذا كيف متى أين الذي التي الذين التي كما مع أو و ثم لا لم لن قد كل بعض بين بعد قبل عند حتى إذا لأن لكن',
  ms: 'ada adalah agar akan atau bagi bahawa belum boleh dalam dari dan dengan dia di ia ini itu juga jika kerana ke kepada kita kurang lebih maka mereka namun oleh pada sebagai saat sahaja sangat sudah saya selepas sehingga semua tanpa tentang untuk yang',
  ko: '이 그 저 것 수 등 및 과 와 은 는 이 가 을 를 에 에서 로 으로 와 과 의 도 만 에게 한 하는 하다 있다 없다 그리고 또는 하지만 그러나 또한 위해 때문에 대한 때 더 가장',
};

const STOP_WORD_SETS = Object.fromEntries(
  Object.entries(STOP_WORDS).map(([locale, words]) => [locale, new Set(words.split(/\s+/u))]),
);

function segmentText(text, granularity, locale) {
  if (typeof Intl.Segmenter === 'function') {
    try {
      const segmenter = new Intl.Segmenter(locale, { granularity });
      return [...segmenter.segment(text)];
    } catch {
      // Fall back for browsers that do not recognize a locale or segmenter option.
    }
  }
  if (granularity === 'sentence') {
    return (text.match(/[^.!?。！？\n]+[.!?。！？]?/gu) || []).map((segment) => ({ segment }));
  }
  return (text.match(/[\p{L}\p{N}]+/gu) || []).map((segment) => ({ segment, isWordLike: true }));
}

export function splitStudySentences(text, locale = 'id') {
  const normalized = String(text ?? '').replace(/\r\n?/gu, '\n').trim();
  if (!normalized) return [];
  return segmentText(normalized, 'sentence', locale)
    .map(({ segment }) => segment.replace(/\s+/gu, ' ').trim())
    .filter(Boolean);
}

function tokenize(sentence, locale) {
  const stopWords = STOP_WORD_SETS[locale] || STOP_WORD_SETS.id;
  return segmentText(sentence, 'word', locale)
    .filter(({ isWordLike, segment }) => isWordLike !== false && /\p{L}/u.test(segment))
    .map(({ segment }) => segment.normalize('NFKC').toLocaleLowerCase(locale))
    .filter((word) => word.length > 1 && !stopWords.has(word));
}

/** Create a lightweight, extractive summary without sending the source text to a service. */
export function summarizeStudyText(text, locale = 'id') {
  const sentences = splitStudySentences(text, locale);
  if (!sentences.length) return { summary: '', points: [] };

  const sentenceTokens = sentences.map((sentence) => tokenize(sentence, locale));
  const documentFrequency = new Map();
  for (const tokens of sentenceTokens) {
    for (const token of new Set(tokens)) {
      documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1);
    }
  }

  const ranked = sentences.map((sentence, index) => {
    const uniqueTokens = new Set(sentenceTokens[index]);
    const score = uniqueTokens.size
      ? [...uniqueTokens].reduce((total, token) => {
        const frequency = documentFrequency.get(token) || 1;
        return total + Math.log(1 + sentences.length / frequency);
      }, 0) / Math.sqrt(uniqueTokens.size)
      : 0;
    // Prefer useful sentences near the start when several sentences score equally.
    return { sentence, index, score: score + (1 / (index + 1)) * 0.08 };
  });

  const pointCount = Math.min(3, sentences.length);
  const byImportance = [...ranked].sort((left, right) => right.score - left.score || left.index - right.index);
  const selected = byImportance.slice(0, pointCount);
  // Retain the opening sentence as a light topic anchor if ranking would otherwise omit it.
  if (sentences.length > pointCount && !selected.some(({ index }) => index === 0)) {
    selected[selected.length - 1] = ranked[0];
  }
  const points = selected
    .sort((left, right) => left.index - right.index)
    .map(({ sentence }) => sentence);

  return {
    summary: points.slice(0, Math.min(2, points.length)).join(' '),
    points,
  };
}

function fail(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function validateExtractedText(text) {
  const cleanText = String(text ?? '').replace(/\u0000/gu, '').trim();
  if (!cleanText) throw fail('emptyFile');
  if (cleanText.length > MAX_STUDY_TEXT_LENGTH) throw fail('textTooLong');
  return cleanText;
}

let pdfjsPromise;
async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    }).catch((error) => {
      pdfjsPromise = null;
      throw error;
    });
  }
  return pdfjsPromise;
}

async function readPdf(file) {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await loadingTask.promise;
  try {
    if (pdf.numPages > MAX_PDF_PAGES) throw fail('tooManyPages');
    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items
        .filter((item) => typeof item.str === 'string')
        .map((item) => `${item.str}${item.hasEOL ? '\n' : ' '}`)
        .join(''));
      if (pages.join('\n').length > MAX_STUDY_TEXT_LENGTH) throw fail('textTooLong');
    }
    const extracted = pages.join('\n').trim();
    if (!extracted) throw fail('pdfNoText');
    return validateExtractedText(extracted);
  } finally {
    await pdf.destroy();
  }
}

/** Read a plain-text or searchable PDF file locally in the browser. */
export async function readStudyFile(file) {
  if (!file) throw fail('missingFile');
  if (file.size > MAX_STUDY_FILE_BYTES) throw fail('fileTooLarge');

  const fileName = String(file.name || '').toLowerCase();
  const isPdf = file.type === 'application/pdf' || fileName.endsWith('.pdf');
  const isText = file.type === 'text/plain' || fileName.endsWith('.txt');
  if (!isPdf && !isText) throw fail('unsupportedFile');

  try {
    return isPdf ? await readPdf(file) : validateExtractedText(await file.text());
  } catch (error) {
    if (error?.code) throw error;
    throw fail('fileReadError');
  }
}
