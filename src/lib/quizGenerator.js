import { SUBJECTS } from '../i18n.js';
import { majors } from '../data.js';
import { generateMaterialQuestions } from './materialQuiz.js';

export const QUIZ_LEVEL_IDS = ['SD', 'SMP', 'SMA', 'UTBK', 'Mahasiswa'];
export const QUIZ_DIFFICULTIES = ['easy', 'medium', 'hard'];
const DIFFICULTY_ORDER = { easy: 0, medium: 1, hard: 2 };
const LEVEL_RANK = { SD: 0, SMP: 1, SMA: 2, UTBK: 3, Mahasiswa: 3 };
const NAME_POOL = ['Alya', 'Bima', 'Dewi', 'Raka', 'Sari', 'Nara', 'Rafi', 'Mira'];
const CONTEXT_POOL = ['di kelas', 'di perpustakaan', 'saat mengerjakan proyek', 'dalam kegiatan belajar kelompok', 'di lingkungan rumah'];

const safeRandom = (rng) => {
  const value = Number(rng());
  return Number.isFinite(value) ? Math.min(0.999999999, Math.max(0, value)) : Math.random();
};
const int = (rng, min, max) => min + Math.floor(safeRandom(rng) * (max - min + 1));
const pick = (items, rng) => items[Math.floor(safeRandom(rng) * items.length)];
const shuffle = (items, rng) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(safeRandom(rng) * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
};
const cleanText = (value) => String(value ?? '').replace(/\s+/gu, ' ').trim();
const slug = (value) => cleanText(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/gu, '').replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '') || 'item';
function hashText(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function makeQuestion(context, family, prompt, correct, distractors, explanation) {
  const questionText = cleanText(prompt);
  const answerText = cleanText(correct);
  const explanationText = cleanText(explanation);
  if (!questionText || !answerText || !explanationText || !Array.isArray(distractors)) return null;
  const wrongAnswers = [...new Set(distractors.map(cleanText).filter((choice) => choice && choice !== answerText))];
  if (wrongAnswers.length < 3) return null;
  const options = shuffle([answerText, ...wrongAnswers.slice(0, 3)], context.rng);
  if (options.length !== 4 || new Set(options).size !== 4) return null;
  const answer = options.indexOf(answerText);
  if (answer < 0 || options.filter((option) => option === answerText).length !== 1) return null;
  const canonical = `${context.level}|${context.subject}|${family.id}|${questionText.toLocaleLowerCase()}`;
  return {
    id: `q-${slug(context.level)}-${slug(context.subject)}-${family.id}-${hashText(canonical)}`,
    familyId: family.id,
    level: context.level,
    subject: context.subject,
    topic: family.topic,
    difficulty: context.difficulty,
    question: questionText,
    options,
    answer,
    explanation: explanationText,
  };
}

function family(id, topic, build, keywords = []) {
  return { id, topic, keywords, build };
}
function factualFamily(id, topic, items, keywords = []) {
  return family(id, topic, ({ level, subject, difficulty, rng }) => {
    const rankedItems = [...items].sort((left, right) => String(left.prompt || '').length - String(right.prompt || '').length);
    const splitAt = Math.max(1, Math.ceil(rankedItems.length / 2));
    const easyItems = rankedItems.slice(0, splitAt);
    const hardItems = rankedItems.slice(Math.floor(rankedItems.length / 2));
    const eligibleItems = difficulty === 'easy' ? easyItems : difficulty === 'hard' ? hardItems : items;
    const item = pick(eligibleItems.length ? eligibleItems : items, rng);
    const name = pick(NAME_POOL, rng);
    const context = pick(CONTEXT_POOL, rng);
    const levelName = { SD: 'sekolah dasar', SMP: 'sekolah menengah pertama', SMA: 'sekolah menengah atas', UTBK: 'persiapan UTBK', Mahasiswa: 'perkuliahan' }[level] || level;
    const basePrompt = typeof item.prompt === 'function'
      ? item.prompt({ name, context, level, subject, difficulty, rng })
      : item.prompt.replaceAll('{name}', name).replaceAll('{context}', context);
    const promptFrames = [
      `${name} sedang berlatih topik “${topic}” untuk ${levelName}. Pilih jawaban yang tepat: ${basePrompt}`,
      `Dalam latihan ${topic.toLocaleLowerCase()} tingkat ${levelName} ${context}, ${name} menjumpai pertanyaan berikut: ${basePrompt}`,
      `Saat mengulas ${topic.toLocaleLowerCase()} pada jenjang ${levelName}, ${name} diminta menjawab: ${basePrompt}`,
    ];
    return { prompt: pick(promptFrames, rng), correct: item.correct, distractors: item.distractors, explanation: item.explanation };
  }, keywords);
}
function numericChoices(correct, steps = [1, 2, 5]) {
  const values = new Set();
  for (const step of steps) {
    values.add(correct + step);
    values.add(correct - step);
    if (values.size >= 3) break;
  }
  values.delete(correct);
  return [...values].slice(0, 3).map(String);
}
function mathQuestion(family, context, prompt, answer, explanation, stepSize = 1) {
  return makeQuestion(context, family, prompt, String(answer), numericChoices(Number(answer), [stepSize, stepSize * 2, stepSize * 5, stepSize * 3]), explanation);
}

const mathAddition = family('math-add-sub', 'Operasi hitung', (context, familyRef) => {
  const base = context.level === 'SD' ? 30 : context.level === 'SMP' ? 180 : 900;
  const scale = context.difficulty === 'easy' ? 1 : context.difficulty === 'medium' ? 3 : 8;
  const a = int(context.rng, 2, base * scale);
  const b = int(context.rng, 2, base * scale);
  const subtract = safeRandom(context.rng) > 0.5;
  const larger = Math.max(a, b); const smaller = Math.min(a, b);
  const left = subtract ? larger : a; const right = subtract ? smaller : b;
  const answer = subtract ? left - right : left + right;
  return mathQuestion(familyRef, context, `Berapakah hasil ${left} ${subtract ? '−' : '+'} ${right}?`, answer, `${left} ${subtract ? '−' : '+'} ${right} = ${answer}.`, Math.max(1, Math.floor(base / 10)));
});
const mathMultiply = family('math-multiply-divide', 'Perkalian dan pembagian', (context, familyRef) => {
  const max = context.level === 'SD' ? (context.difficulty === 'hard' ? 20 : 12) : context.difficulty === 'easy' ? 12 : 30;
  const a = int(context.rng, 2, max); const b = int(context.rng, 2, Math.min(max, 15));
  const divide = safeRandom(context.rng) > 0.55;
  const answer = a * b;
  const prompt = divide ? `Sebuah jumlah ${answer} dibagi rata ke ${a} kelompok. Berapa isi setiap kelompok?` : `Berapakah hasil ${a} × ${b}?`;
  return mathQuestion(familyRef, context, prompt, divide ? b : answer, divide ? `${answer} ÷ ${a} = ${b}.` : `${a} × ${b} = ${answer}.`, Math.max(1, Math.floor(answer / 10)));
});
const mathFractions = family('math-fractions', 'Pecahan', (context, familyRef) => {
  const denominator = pick([4, 5, 6, 8, 10, 12], context.rng);
  const numerator = int(context.rng, 1, denominator - 1);
  const divisor = gcd(numerator, denominator);
  const answer = `${numerator / divisor}/${denominator / divisor}`;
  const alternatives = new Set([`${numerator}/${denominator}`, `${Math.min(denominator - 1, numerator + 1)}/${denominator}`, `${numerator}/${Math.min(12, denominator + 1)}`, `${Math.max(1, numerator - 1)}/${denominator}`]);
  alternatives.delete(answer);
  const distractors = [...alternatives].slice(0, 3);
  while (distractors.length < 3) distractors.push(`${distractors.length + 2}/${denominator + distractors.length + 2}`);
  return makeQuestion(context, familyRef, `Sederhanakan pecahan ${numerator}/${denominator}.`, answer, distractors, `Pembilang dan penyebut dibagi ${divisor}, sehingga ${numerator}/${denominator} = ${answer}.`);
});
const mathPercent = family('math-percent', 'Persentase', (context, familyRef) => {
  const percent = pick(context.difficulty === 'hard' ? [12, 15, 18, 25, 35, 40] : [10, 20, 25, 50], context.rng);
  const base = int(context.rng, 2, 20) * (percent % 10 === 0 ? 10 : 20);
  const answer = base * percent / 100;
  return mathQuestion(familyRef, context, `Berapakah ${percent}% dari ${base}?`, answer, `${percent}% × ${base} = ${answer}.`, Math.max(1, Math.floor(base / 20)));
});
const mathRatio = family('math-ratio', 'Rasio dan perbandingan', (context, familyRef) => {
  const x = int(context.rng, 2, 8); const y = int(context.rng, 2, 9); const multiplier = int(context.rng, 2, 12);
  const answer = y * multiplier;
  return mathQuestion(familyRef, context, `Perbandingan tepung dan air adalah ${x}:${y}. Jika tepung yang dipakai ${x * multiplier} gelas, berapa gelas air yang dibutuhkan agar perbandingan tetap?`, answer, `Faktor pengalinya ${multiplier}, jadi air = ${y} × ${multiplier} = ${answer} gelas.`, Math.max(1, Math.floor(answer / 6)));
});
const mathLinear = family('math-linear-equation', 'Persamaan linear', (context, familyRef) => {
  const a = int(context.rng, 2, context.difficulty === 'hard' ? 12 : 8); const x = int(context.rng, 2, 20);
  const b = int(context.rng, 1, 30) * (safeRandom(context.rng) > 0.5 ? 1 : -1); const c = a * x + b;
  const answer = x;
  const wrong = [x + 1, Math.max(0, x - 1), x + int(context.rng, 2, 5)];
  return makeQuestion(context, familyRef, `Tentukan nilai x: ${a}x ${b < 0 ? '− ' + Math.abs(b) : '+ ' + b} = ${c}.`, `x = ${answer}`, wrong.map((value) => `x = ${value}`), `Tambahkan ${b < 0 ? Math.abs(b) : -b} pada kedua ruas: ${a}x = ${a * x}. Bagi dengan ${a}, sehingga x = ${answer}.`);
});
const mathGeometry = family('math-geometry', 'Geometri dan pengukuran', (context, familyRef) => {
  const a = int(context.rng, 3, 30); const b = int(context.rng, 2, 24); const askArea = safeRandom(context.rng) > 0.45;
  const answer = askArea ? a * b : 2 * (a + b);
  const prompt = askArea ? `Sebuah persegi panjang memiliki panjang ${a} cm dan lebar ${b} cm. Berapa luasnya?` : `Sebuah persegi panjang memiliki panjang ${a} cm dan lebar ${b} cm. Berapa kelilingnya?`;
  return mathQuestion(familyRef, context, prompt, answer, askArea ? `Luas = panjang × lebar = ${a} × ${b} = ${answer} cm².` : `Keliling = 2 × (panjang + lebar) = 2 × (${a} + ${b}) = ${answer} cm.`, Math.max(1, Math.floor(answer / 12)));
});
const mathMean = family('math-statistics', 'Statistika dasar', (context, familyRef) => {
  const values = Array.from({ length: 4 }, () => int(context.rng, 2, context.level === 'SD' ? 30 : 100));
  const total = values.reduce((sum, value) => sum + value, 0); const answer = total / values.length;
  return mathQuestion(familyRef, context, `Nilai empat kuis adalah ${values.join(', ')}. Berapa nilai rata-ratanya?`, answer, `Rata-rata = (${values.join(' + ')}) ÷ 4 = ${total} ÷ 4 = ${answer}.`, Math.max(1, Math.floor(total / 12)));
});
const mathProbability = family('math-probability', 'Peluang', (context, familyRef) => {
  const total = int(context.rng, 5, 20); const favorable = int(context.rng, 1, total - 1);
  const answer = `${favorable}/${total}`;
  const distractors = [...new Set([`${total - favorable}/${total}`, `${favorable}/${total + 1}`, `${favorable + 1}/${total}`])].filter((value) => value !== answer);
  while (distractors.length < 3) distractors.push(`${int(context.rng, 1, total - 1)}/${total + 2 + distractors.length}`);
  return makeQuestion(context, familyRef, `Sebuah kantong berisi ${favorable} kelereng merah dan ${total - favorable} kelereng biru. Peluang mengambil satu kelereng merah adalah…`, answer, distractors, `Peluang = jumlah hasil yang diinginkan ÷ seluruh hasil = ${favorable}/${total}.`);
});
const mathExponent = family('math-exponents', 'Pangkat dan pola', (context, familyRef) => {
  const base = int(context.rng, 2, context.difficulty === 'hard' ? 12 : 9); const power = pick([2, 3], context.rng);
  const answer = base ** power;
  return mathQuestion(familyRef, context, `Berapakah ${base}${power === 2 ? '²' : '³'}?`, answer, `${base}${power === 2 ? '²' : '³'} berarti ${Array(power).fill(base).join(' × ')} = ${answer}.`, Math.max(1, Math.floor(answer / 10)));
});
function gcd(a, b) { let x = Math.abs(a); let y = Math.abs(b); while (y) [x, y] = [y, x % y]; return x || 1; }

const mathFamilies = (level) => {
  if (level === 'SD') return [mathAddition, mathMultiply, mathFractions, mathGeometry];
  if (level === 'SMP') return [mathAddition, mathMultiply, mathFractions, mathPercent, mathRatio, mathLinear, mathGeometry, mathMean];
  return [mathAddition, mathMultiply, mathFractions, mathPercent, mathRatio, mathLinear, mathGeometry, mathMean, mathProbability, mathExponent];
};

function factItem(prompt, correct, distractors, explanation) { return { prompt, correct, distractors, explanation }; }
function staticFamily(id, topic, entries, keywords = []) { return factualFamily(id, topic, entries, keywords); }

const indonesiaFamilies = [
  staticFamily('id-vocabulary', 'Kosakata dan makna kata', [
    factItem('Sinonim kata “cermat” adalah…', 'teliti', ['terburu-buru', 'berisik', 'ragu-ragu'], 'Cermat berarti teliti dan berhati-hati.'),
    factItem('Antonim kata “hemat” adalah…', 'boros', ['irit', 'sederhana', 'terukur'], 'Boros merupakan lawan makna hemat.'),
    factItem('Makna kata “lestari” paling dekat dengan…', 'tetap terjaga', ['cepat berubah', 'mudah rusak', 'sulit ditemukan'], 'Lestari berarti tetap terpelihara atau terjaga.'),
    factItem('Kata yang paling tepat menggantikan “gembira” adalah…', 'senang', ['cemas', 'lelah', 'marah'], 'Gembira dan senang memiliki makna yang berdekatan.'),
    factItem('Arti “mandiri” dalam konteks belajar adalah…', 'mampu berusaha sendiri dengan tanggung jawab', ['selalu bekerja tanpa aturan', 'menolak semua bantuan', 'menghindari tugas bersama'], 'Mandiri berarti mampu melakukan sesuatu dengan tanggung jawab; bukan menolak bantuan yang diperlukan.'),
    factItem('Kata “prioritas” berarti…', 'hal yang didahulukan', ['hal yang terlupakan', 'hasil yang tidak pasti', 'aturan yang diabaikan'], 'Prioritas adalah sesuatu yang dianggap penting dan didahulukan.'),
  ], ['sinonim', 'antonim', 'makna', 'kosakata']),
  staticFamily('id-sentence', 'Kalimat efektif dan ejaan', [
    factItem('Kalimat yang paling efektif adalah…', 'Para siswa berdiskusi tentang hasil pengamatan.', ['Para siswa-siswa berdiskusi tentang hasil pengamatan.', 'Para siswa sedang melakukan kegiatan berdiskusi bersama-sama.', 'Siswa-siswa para berdiskusi hasil pengamatan tentang.'], 'Kalimat efektif menghindari pengulangan bentuk jamak dan kata yang tidak diperlukan.'),
    factItem('Tanda baca yang tepat untuk mengakhiri kalimat tanya adalah…', 'tanda tanya (?)', ['tanda titik (.)', 'tanda koma (,)', 'tanda seru (!)'], 'Kalimat yang meminta jawaban diakhiri tanda tanya.'),
    factItem('Penulisan kata depan yang benar terdapat pada pilihan…', 'Buku itu disimpan di dalam tas.', ['Buku itu disimpan didalam tas.', 'Buku itu di simpan didalam tas.', 'Buku itu disimpan di-dalam tas.'], 'Kata depan “di” yang menunjukkan tempat ditulis terpisah.'),
    factItem('Kata hubung yang tepat untuk menunjukkan sebab adalah…', 'karena', ['tetapi', 'kemudian', 'atau'], '“Karena” menghubungkan sebab dengan akibat.'),
    factItem('Kalimat ajakan yang menggunakan ejaan baku adalah…', 'Mari kita menjaga kebersihan kelas.', ['Mari kita jaga kebersihan kelas?', 'Mari menjaga kebersihan kelas kah.', 'Mari kebersihan kelas kita jaga.'], 'Kalimat ajakan dapat dimulai dengan “mari” dan disusun jelas.'),
  ], ['kalimat', 'ejaan', 'tanda baca', 'kata hubung']),
  staticFamily('id-reading', 'Ide pokok dan pemahaman bacaan', [
    factItem('Rani membaca: “Taman sekolah ditanami berbagai bunga. Setiap Jumat, siswa bergiliran menyiramnya.” Ide pokok bacaan tersebut adalah…', 'Taman sekolah dirawat bersama oleh siswa.', ['Bunga hanya tumbuh pada hari Jumat.', 'Siswa tidak menyukai taman sekolah.', 'Taman sekolah tidak memiliki tanaman.'], 'Dua kalimat menjelaskan taman sekolah dan kegiatan merawatnya.'),
    factItem('Bacaan: “Perpustakaan membuka layanan peminjaman sampai sore. Pengunjung dapat membaca di tempat atau membawa buku pulang.” Simpulan yang sesuai adalah…', 'Perpustakaan menyediakan pilihan layanan membaca dan meminjam.', ['Semua buku harus dibeli pengunjung.', 'Perpustakaan hanya buka pada pagi hari.', 'Pengunjung dilarang membaca di tempat.'], 'Bacaan menyebut dua layanan: membaca di tempat dan meminjam.'),
    factItem('Bacaan: “Memilah sampah memudahkan bahan yang masih dapat digunakan untuk diproses kembali.” Manfaat memilah sampah adalah…', 'mempermudah pengolahan kembali bahan yang sesuai', ['menghilangkan semua jenis sampah seketika', 'membuat semua bahan dapat dimakan', 'mengubah sampah menjadi air bersih'], 'Pemilahan membantu proses pengolahan bahan yang dapat didaur ulang.'),
    factItem('Bacaan: “Kelompok belajar membagi tugas dan menentukan waktu diskusi. Setiap anggota menyiapkan satu sumber.” Sikap yang tampak adalah…', 'kerja sama dan tanggung jawab', ['persaingan tanpa aturan', 'ketergantungan pada satu anggota', 'menghindari kegiatan belajar'], 'Pembagian tugas dan persiapan anggota menunjukkan kerja sama dan tanggung jawab.'),
  ], ['ide pokok', 'bacaan', 'simpulan', 'informasi']),
  staticFamily('id-inference', 'Simpulan dan informasi tersirat', [
    factItem('Dika membawa payung dan mengenakan jas hujan sebelum berangkat. Kesimpulan paling masuk akal adalah…', 'Dika memperkirakan atau menghadapi cuaca hujan.', ['Dika akan pergi berenang.', 'Dika tidak membawa barang apa pun.', 'Dika sedang berada di dalam kelas.'], 'Payung dan jas hujan berkaitan dengan perlindungan saat hujan.'),
    factItem('Sebuah pengumuman meminta peserta hadir 15 menit sebelum kegiatan. Peserta sebaiknya…', 'datang lebih awal dari waktu mulai', ['datang setelah kegiatan selesai', 'mengabaikan waktu yang ditentukan', 'menunggu pengumuman kedua'], 'Instruksi tersebut meminta peserta hadir sebelum kegiatan dimulai.'),
    factItem('Lina mematikan lampu saat ruang kelas kosong. Tindakan itu menunjukkan…', 'penggunaan energi secara bijak', ['pemborosan listrik', 'larangan belajar', 'pemindahan kelas'], 'Mematikan lampu yang tidak digunakan membantu menghemat energi.'),
    factItem('Kelompok menguji ulang jembatan mini setelah salah satu sambungan lepas. Mereka sedang…', 'memeriksa dan memperbaiki hasil uji', ['menghindari evaluasi', 'menghapus seluruh data', 'menyimpulkan tanpa bukti'], 'Menguji ulang sambungan merupakan bagian dari evaluasi dan perbaikan.'),
  ], ['simpulan', 'inferensi', 'informasi tersirat']),
];

const englishFamilies = [
  staticFamily('en-vocabulary', 'Vocabulary in context', [
    factItem('In the sentence “The instructions are clear,” what does “clear” mean?', 'easy to understand', ['very expensive', 'hard to find', 'almost finished'], '“Clear” means understandable in this context.'),
    factItem('Choose the closest meaning of “careful.”', 'cautious and attentive', ['quick and noisy', 'angry and tired', 'late and absent'], 'A careful person pays attention and avoids unnecessary mistakes.'),
    factItem('In “Mira borrowed a book,” “borrowed” means she…', 'took it temporarily and will return it', ['bought it permanently', 'wrote the whole book', 'threw it away'], 'To borrow means to use something temporarily and return it.'),
    factItem('Which word is the opposite of “increase”?', 'decrease', ['improve', 'continue', 'include'], 'Decrease means to become smaller or lower.'),
    factItem('“Reliable information” is information that is…', 'trustworthy and supported', ['always entertaining', 'very short', 'written in capital letters'], 'Reliable information can be trusted and checked.'),
  ], ['vocabulary', 'meaning', 'synonym', 'antonym']),
  staticFamily('en-grammar', 'Grammar and sentence structure', [
    factItem('Choose the correct sentence.', 'She studies science every afternoon.', ['She study science every afternoon.', 'She studying science every afternoon.', 'She are study science every afternoon.'], 'In the simple present, “she” takes the verb form “studies.”'),
    factItem('Complete the sentence: “They ___ ready for the lesson.”', 'are', ['is', 'am', 'be'], '“They” pairs with “are.”'),
    factItem('Choose the correct past-tense sentence.', 'We visited the museum yesterday.', ['We visit the museum yesterday.', 'We visits the museum yesterday.', 'We visiting the museum yesterday.'], '“Yesterday” points to the past; “visited” is the past form.'),
    factItem('Which word completes the sentence: “I have ___ apple”?', 'an', ['a', 'thee', 'some of'], 'Use “an” before a vowel sound in this sentence.'),
    factItem('Choose the correct question form.', 'Where does Rafi live?', ['Where Rafi does live?', 'Where do Rafi lives?', 'Where living Rafi?'], 'For “Rafi” (he), use “does” followed by the base verb “live.”'),
  ], ['grammar', 'tense', 'sentence', 'structure']),
  staticFamily('en-prepositions', 'Prepositions and usage', [
    factItem('Complete the sentence: “The notebook is ___ the table.”', 'on', ['between to', 'during', 'towards of'], '“On” describes something resting on a surface.'),
    factItem('Complete the sentence: “Our class starts ___ 8 a.m.”', 'at', ['on', 'by to', 'between'], 'Use “at” with a specific clock time.'),
    factItem('Choose the natural phrase.', 'interested in science', ['interested on science', 'interested at science', 'interested for science'], 'The standard collocation is “interested in.”'),
    factItem('Complete the sentence: “The library is ___ the school and the park.”', 'between', ['during', 'inside of to', 'across at'], '“Between” describes a position separating two places.'),
  ], ['preposition', 'usage', 'place', 'time']),
  staticFamily('en-reading', 'Reading comprehension', [
    factItem('Read: “Nora checks two sources before adding a claim to her report.” What does Nora value?', 'reliable evidence', ['finishing without checking', 'using the longest words', 'avoiding all research'], 'Checking sources helps support a claim with evidence.'),
    factItem('Read: “The team moved its meeting online because heavy rain delayed travel.” Why did the team meet online?', 'Travel was delayed by the rain.', ['The team had finished the project.', 'The meeting was cancelled permanently.', 'The internet was unavailable.'], 'The passage directly links the online meeting to delayed travel.'),
    factItem('Read: “Sam planted herbs in small pots and watered them regularly.” What can be inferred?', 'Sam is caring for growing plants.', ['Sam is harvesting a forest.', 'Sam has stopped watering plants.', 'Sam is studying ocean currents.'], 'Planting and watering herbs suggests plant care.'),
    factItem('Read: “The notice asks visitors to return borrowed equipment by Friday.” What should visitors do?', 'return the equipment no later than Friday', ['keep it until next year', 'leave it outside in the rain', 'borrow a different item without asking'], 'The notice states a Friday return deadline.'),
  ], ['reading', 'comprehension', 'inference', 'passage']),
];

const arabicFamilies = [
  staticFamily('ar-vocabulary', 'Kosakata Bahasa Arab dasar', [
    factItem('Dalam kosakata Arab dasar, “kitāb” berarti…', 'buku', ['air', 'rumah', 'tangan'], '“Kitāb” berarti buku.'),
    factItem('Arti “mā’” (ماء) adalah…', 'air', ['sekolah', 'pintu', 'matahari'], '“Mā’” berarti air.'),
    factItem('Kata “bayt” (بيت) berarti…', 'rumah', ['buku', 'jalan', 'guru'], '“Bayt” berarti rumah.'),
    factItem('Ungkapan “syukran” (شكراً) digunakan untuk mengatakan…', 'terima kasih', ['selamat pagi', 'sampai jumpa', 'silakan duduk'], '“Syukran” berarti terima kasih.'),
    factItem('Kata “madrasah” (مدرسة) berarti…', 'sekolah', ['pasar', 'air', 'keluarga'], '“Madrasah” berarti sekolah.'),
  ], ['kosakata', 'terjemahan', 'arti kata']),
  staticFamily('ar-reading', 'Kosakata dan penggunaan', [
    factItem('Dalam ungkapan dasar, “marḥaban” (مرحباً) biasa digunakan untuk…', 'menyapa atau mengatakan halo', ['mengucapkan selamat tinggal', 'meminta maaf', 'menanyakan harga'], '“Marḥaban” merupakan sapaan atau halo.'),
    factItem('Arti “ṣabāḥ al-khayr” (صباح الخير) adalah…', 'selamat pagi', ['selamat malam', 'terima kasih', 'sampai besok'], 'Ungkapan tersebut berarti selamat pagi.'),
    factItem('Kata “muʿallim” (معلّم) merujuk pada…', 'guru laki-laki', ['petani', 'pelajar perempuan', 'dokter'], '“Muʿallim” adalah guru laki-laki dalam kosakata dasar.'),
    factItem('Kata “ṭālib” (طالب) merujuk pada…', 'pelajar laki-laki', ['sekolah', 'buku', 'keluarga'], '“Ṭālib” berarti pelajar laki-laki.'),
  ], ['ungkapan', 'sapaan', 'kosakata']),
  staticFamily('ar-sentence', 'Pola ungkapan sederhana', [
    factItem('Ungkapan “min faḍlik” (من فضلك) dapat digunakan untuk…', 'meminta sesuatu dengan sopan', ['menyatakan warna', 'menghitung jumlah', 'menyebutkan waktu lampau'], '“Min faḍlik” bermakna “tolong/silakan” secara sopan.'),
    factItem('Jika seseorang berkata “maʿa as-salāmah” (مع السلامة), maknanya adalah…', 'sampai jumpa / selamat jalan', ['selamat pagi', 'terima kasih', 'di mana sekolah?'], 'Ungkapan tersebut digunakan saat berpisah.'),
    factItem('Kata “kabīr” (كبير) berarti…', 'besar', ['kecil', 'baru', 'jauh'], '“Kabīr” berarti besar.'),
    factItem('Kata “ṣaghīr” (صغير) berarti…', 'kecil', ['tinggi', 'cepat', 'mahal'], '“Ṣaghīr” berarti kecil.'),
  ], ['ungkapan', 'makna', 'kata sifat']),
];
const japaneseFamilies = [
  staticFamily('ja-vocabulary', 'Kosakata Bahasa Jepang dasar', [
    factItem('Dalam Bahasa Jepang, “mizu” (水) berarti…', 'air', ['buku', 'sekolah', 'teman'], '“Mizu” berarti air.'),
    factItem('Kata “hon” (本) berarti…', 'buku', ['rumah', 'makanan', 'pagi'], '“Hon” berarti buku.'),
    factItem('“Gakkō” (学校) berarti…', 'sekolah', ['laut', 'kucing', 'kereta'], '“Gakkō” berarti sekolah.'),
    factItem('Arti “neko” (猫) adalah…', 'kucing', ['anjing', 'ikan', 'burung'], '“Neko” berarti kucing.'),
    factItem('Ungkapan “arigatō” (ありがとう) digunakan untuk mengatakan…', 'terima kasih', ['selamat pagi', 'maaf', 'sampai jumpa'], '“Arigatō” berarti terima kasih.'),
  ], ['kosakata', 'arti kata', 'terjemahan']),
  staticFamily('ja-usage', 'Ungkapan Bahasa Jepang', [
    factItem('Sapaan “ohayō gozaimasu” (おはようございます) berarti…', 'selamat pagi', ['selamat malam', 'terima kasih', 'selamat tinggal'], 'Ungkapan ini merupakan sapaan sopan pada pagi hari.'),
    factItem('Kata “tomodachi” (友達) berarti…', 'teman', ['guru', 'buku', 'air'], '“Tomodachi” berarti teman.'),
    factItem('Kata “aka” (赤) berarti warna…', 'merah', ['biru', 'hijau', 'putih'], '“Aka” berarti merah.'),
    factItem('Kata “taberu” (食べる) berarti…', 'makan', ['membaca', 'berlari', 'menulis'], '“Taberu” berarti makan.'),
  ], ['ungkapan', 'sapaan', 'warna', 'kata kerja']),
  staticFamily('ja-sentence', 'Pola kata Bahasa Jepang', [
    factItem('Kata “hayai” (早い / 速い) dapat berarti…', 'cepat atau awal, sesuai konteks', ['selalu mahal', 'tidak berwarna', 'di bawah meja'], '“Hayai” dapat bermakna cepat atau awal bergantung kanji dan konteks.'),
    factItem('Partikel “wa” (は) dalam pola dasar kalimat umumnya menandai…', 'topik pembicaraan', ['bentuk jamak bahasa Indonesia', 'waktu lampau saja', 'tanda tanya'], 'Partikel “wa” menandai topik dalam banyak kalimat dasar.'),
    factItem('Kata “sensei” (先生) biasa digunakan untuk menyapa…', 'guru atau orang yang dihormati karena keahliannya', ['teman sebaya saja', 'benda mati', 'tempat tinggal'], '“Sensei” merupakan sapaan untuk guru dan sejumlah profesi ahli.'),
    factItem('Kata “suki” (好き) menyatakan…', 'suka / menyukai', ['tidak tahu', 'berangkat', 'membeli'], '“Suki” menyatakan suka atau ketertarikan.'),
  ], ['partikel', 'ungkapan', 'makna']),
];
const koreanFamilies = [
  staticFamily('ko-vocabulary', 'Kosakata Bahasa Korea dasar', [
    factItem('Dalam Bahasa Korea, “mul” (물) berarti…', 'air', ['rumah', 'buku', 'sekolah'], '“Mul” berarti air.'),
    factItem('Kata “chaek” (책) berarti…', 'buku', ['makanan', 'teman', 'jalan'], '“Chaek” berarti buku.'),
    factItem('“Hakgyo” (학교) berarti…', 'sekolah', ['laut', 'rumah', 'pagi'], '“Hakgyo” berarti sekolah.'),
    factItem('“Chingu” (친구) berarti…', 'teman', ['guru', 'air', 'keluarga'], '“Chingu” berarti teman.'),
    factItem('Ungkapan “gamsahamnida” (감사합니다) berarti…', 'terima kasih', ['selamat pagi', 'sampai jumpa', 'silakan masuk'], '“Gamsahamnida” adalah ungkapan terima kasih yang sopan.'),
  ], ['kosakata', 'arti kata', 'terjemahan']),
  staticFamily('ko-usage', 'Ungkapan Bahasa Korea', [
    factItem('Sapaan “annyeonghaseyo” (안녕하세요) digunakan untuk…', 'menyapa dengan sopan', ['mengucapkan selamat tinggal saja', 'menanyakan harga', 'menyebut warna'], '“Annyeonghaseyo” adalah sapaan sopan.'),
    factItem('Kata “meokda” (먹다) berarti…', 'makan', ['menulis', 'membaca', 'berjalan'], '“Meokda” berarti makan.'),
    factItem('Kata “ppareuda” (빠르다) berarti…', 'cepat', ['lambat', 'kecil', 'dingin'], '“Ppareuda” berarti cepat.'),
    factItem('Kata “bada” (바다) berarti…', 'laut', ['gunung', 'sekolah', 'buku'], '“Bada” berarti laut.'),
  ], ['ungkapan', 'kata kerja', 'kata sifat']),
  staticFamily('ko-sentence', 'Pola kata Bahasa Korea', [
    factItem('Akhiran sopan “-imnida / -입니다” biasanya digunakan dalam…', 'pernyataan formal atau sopan', ['kalimat yang selalu berbentuk jamak', 'kata kerja lampau saja', 'nama angka pecahan'], '“-imnida” membentuk pernyataan sopan/formal dalam konteks dasar.'),
    factItem('Kata “haksaeng” (학생) berarti…', 'siswa atau mahasiswa', ['dokter', 'buku', 'keluarga'], '“Haksaeng” berarti siswa atau mahasiswa.'),
    factItem('Kata “jib” (집) berarti…', 'rumah', ['laut', 'air', 'guru'], '“Jib” berarti rumah.'),
    factItem('Kata “joayo” (좋아요) dapat berarti…', 'baik / saya suka', ['kemarin', 'sangat jauh', 'tidak ada'], '“Joayo” dapat digunakan untuk menyatakan baik atau suka.'),
  ], ['akhiran', 'ungkapan', 'makna']),
];

const scienceBiology = [
  staticFamily('bio-cells', 'Sel dan organ tubuh', [
    factItem('Organel yang berperan menghasilkan sebagian besar energi sel adalah…', 'mitokondria', ['dinding sel', 'vakuola', 'membran luar'], 'Mitokondria merupakan tempat penting respirasi sel untuk menghasilkan ATP.'),
    factItem('Bagian tumbuhan yang banyak menyerap air dari tanah adalah…', 'akar', ['bunga', 'buah', 'mahkota daun'], 'Akar menyerap air dan mineral dari tanah.'),
    factItem('Klorofil pada daun membantu proses…', 'penyerapan energi cahaya untuk fotosintesis', ['pencernaan makanan di lambung', 'pembentukan batuan', 'penguapan air laut'], 'Klorofil menyerap cahaya yang digunakan dalam fotosintesis.'),
    factItem('Organ yang memompa darah ke seluruh tubuh adalah…', 'jantung', ['paru-paru', 'lambung', 'ginjal'], 'Jantung memompa darah melalui sistem peredaran darah.'),
  ], ['sel', 'organ', 'tumbuhan', 'tubuh']),
  staticFamily('bio-ecosystem', 'Ekosistem dan lingkungan', [
    factItem('Dalam rantai makanan, tumbuhan hijau umumnya berperan sebagai…', 'produsen', ['konsumen puncak', 'pengurai utama', 'benda tak hidup'], 'Tumbuhan membuat bahan organik melalui fotosintesis sehingga disebut produsen.'),
    factItem('Organisme yang membantu menguraikan sisa makhluk hidup antara lain…', 'jamur dan bakteri', ['batu dan pasir', 'awan dan angin', 'plastik dan kaca'], 'Jamur dan bakteri berperan sebagai pengurai.'),
    factItem('Jika populasi pemangsa turun tajam, populasi mangsa dapat…', 'meningkat, jika faktor lain tetap', ['selalu langsung punah', 'berubah menjadi produsen', 'tidak mungkin berubah'], 'Berkurangnya pemangsa dapat mengurangi tekanan predasi pada mangsa.'),
    factItem('Keanekaragaman hayati membantu ekosistem karena…', 'menyediakan beragam peran dan mendukung keseimbangan', ['semua organisme memiliki fungsi yang sama', 'menghentikan seluruh perubahan alam', 'menghilangkan kebutuhan energi'], 'Keanekaragaman mendukung berbagai fungsi ekologis dan ketahanan ekosistem.'),
  ], ['ekosistem', 'lingkungan', 'rantai makanan']),
  staticFamily('bio-genetics', 'Pewarisan sifat dan reproduksi', [
    factItem('Unit dasar pewarisan sifat yang terdapat pada DNA disebut…', 'gen', ['jaringan', 'organ', 'ekosistem'], 'Gen adalah bagian DNA yang membawa informasi pewarisan sifat.'),
    factItem('Penyerbukan pada tumbuhan berbunga adalah perpindahan serbuk sari ke…', 'kepala putik', ['akar', 'daun muda', 'batang bawah'], 'Penyerbukan terjadi saat serbuk sari sampai ke kepala putik.'),
    factItem('Dua orang tua menyumbangkan informasi genetik kepada keturunannya. Hal ini termasuk…', 'reproduksi seksual', ['fotosintesis', 'penguapan', 'pembelahan batuan'], 'Reproduksi seksual melibatkan kontribusi materi genetik dari dua gamet.'),
    factItem('Sifat yang tampak pada organisme dipengaruhi oleh…', 'gen dan lingkungan', ['warna benda di sekitarnya saja', 'satu faktor yang selalu sama', 'cuaca pada satu hari saja'], 'Fenotipe dapat dipengaruhi interaksi gen dan lingkungan.'),
  ], ['genetika', 'reproduksi', 'pewarisan sifat']),
];
const physicsFamilies = [
  family('physics-speed', 'Gerak dan kecepatan', (context, familyRef) => {
    const speed = int(context.rng, 3, context.difficulty === 'hard' ? 32 : 20); const time = int(context.rng, 2, 12); const distance = speed * time;
    const ask = safeRandom(context.rng) > 0.5;
    return mathQuestion(familyRef, context, ask ? `Sebuah sepeda bergerak dengan kecepatan ${speed} km/jam selama ${time} jam. Berapa jarak yang ditempuh?` : `Sebuah kendaraan menempuh ${distance} km dalam ${time} jam. Berapa kecepatan rata-ratanya?`, ask ? distance : speed, ask ? `Jarak = kecepatan × waktu = ${speed} × ${time} = ${distance} km.` : `Kecepatan = jarak ÷ waktu = ${distance} ÷ ${time} = ${speed} km/jam.`, Math.max(1, Math.floor(speed / 3)));
  }, ['jarak', 'waktu', 'gerak']),
  family('physics-density', 'Massa jenis', (context, familyRef) => {
    const density = int(context.rng, 2, 15); const volume = int(context.rng, 2, 20); const mass = density * volume;
    return mathQuestion(familyRef, context, `Sebuah benda bermassa ${mass} g dan volumenya ${volume} cm³. Berapa massa jenisnya?`, density, `Massa jenis = massa ÷ volume = ${mass} ÷ ${volume} = ${density} g/cm³.`, Math.max(1, Math.floor(density / 2)));
  }, ['massa jenis', 'massa', 'volume']),
  family('physics-electricity', 'Listrik dan energi', (context, familyRef) => {
    const current = int(context.rng, 1, 8); const resistance = int(context.rng, 2, 20); const voltage = current * resistance;
    return mathQuestion(familyRef, context, `Arus listrik ${current} A mengalir melalui hambatan ${resistance} Ω. Menurut hukum Ohm, berapa tegangannya?`, voltage, `Hukum Ohm: V = I × R = ${current} × ${resistance} = ${voltage} V.`, Math.max(1, Math.floor(voltage / 10)));
  }, ['listrik', 'hukum ohm', 'tegangan']),
  staticFamily('physics-energy', 'Gaya dan energi', [
    factItem('Satuan SI untuk gaya adalah…', 'newton', ['joule', 'watt', 'pascal'], 'Gaya diukur dalam newton (N).'),
    factItem('Energi yang dimiliki benda karena geraknya disebut energi…', 'kinetik', ['potensial gravitasi saja', 'kimiawi saja', 'bunyi saja'], 'Energi kinetik berkaitan dengan gerak benda.'),
    factItem('Gaya gesek pada umumnya bekerja…', 'melawan arah gerak relatif permukaan', ['selalu searah gerak', 'tegak lurus pada setiap benda', 'tanpa kontak atau interaksi'], 'Gaya gesek cenderung menentang gerak relatif antara permukaan.'),
    factItem('Alat sederhana yang membantu mengubah arah gaya adalah…', 'katrol tetap', ['termometer', 'kompas', 'mikroskop'], 'Katrol tetap dapat mengubah arah gaya tarik.'),
  ], ['gaya', 'energi', 'gerak']),
];
const chemistryFamilies = [
  staticFamily('chemistry-atoms', 'Atom, unsur, dan senyawa', [
    factItem('Simbol kimia untuk unsur oksigen adalah…', 'O', ['Ox', 'Og', 'On'], 'Simbol standar oksigen adalah O.'),
    factItem('Rumus kimia air adalah…', 'H₂O', ['CO₂', 'NaCl', 'O₂H₂'], 'Molekul air tersusun dari dua atom hidrogen dan satu atom oksigen.'),
    factItem('Nomor atom suatu unsur menunjukkan jumlah…', 'proton dalam inti atom', ['neutron dan elektron bebas digabung', 'molekul dalam satu liter', 'lapisan kulit atom'], 'Nomor atom sama dengan jumlah proton di dalam inti.'),
    factItem('NaCl dikenal sebagai…', 'natrium klorida', ['karbon dioksida', 'asam asetat', 'air murni'], 'NaCl adalah rumus natrium klorida.'),
  ], ['atom', 'unsur', 'senyawa', 'rumus kimia']),
  family('chemistry-molar-mass', 'Massa molekul relatif', (context, familyRef) => {
    const hydrogen = int(context.rng, 1, 3); const oxygen = pick([16, 32], context.rng);
    const formula = oxygen === 16 ? `H${hydrogen === 1 ? '' : hydrogen}O` : `H${hydrogen === 1 ? '' : hydrogen}O₂`;
    const answer = hydrogen + oxygen;
    return mathQuestion(familyRef, context, `Gunakan Ar H = 1 dan O = ${oxygen === 16 ? 16 : 16}. Berapa Mr senyawa ${formula}?`, answer, `Mr = jumlah Ar tiap atom = (${hydrogen} × 1) + ${oxygen} = ${answer}.`, Math.max(1, Math.floor(answer / 10)));
  }, ['Mr', 'massa molekul', 'stoikiometri']),
  staticFamily('chemistry-mixtures', 'Campuran dan perubahan zat', [
    factItem('Campuran yang komponennya tersebar merata disebut…', 'campuran homogen', ['campuran heterogen', 'unsur tunggal', 'senyawa murni'], 'Campuran homogen memiliki komposisi seragam pada seluruh bagiannya.'),
    factItem('Metode yang sesuai untuk memisahkan pasir dari air adalah…', 'filtrasi', ['kromatografi kertas saja', 'sublimasi logam', 'distilasi gas tanpa alat'], 'Filtrasi menyaring padatan tak larut dari cairan.'),
    factItem('Perubahan es menjadi air cair termasuk perubahan…', 'fisika', ['kimia yang selalu menghasilkan gas', 'inti atom', 'biologi'], 'Perubahan wujud tidak membentuk zat baru.'),
    factItem('Larutan dengan pH kurang dari 7 pada umumnya bersifat…', 'asam', ['basa', 'netral', 'logam'], 'Pada skala pH, nilai di bawah 7 menunjukkan sifat asam.'),
  ], ['campuran', 'pemisahan', 'perubahan zat', 'pH']),
  staticFamily('chemistry-reaction', 'Reaksi dan kekekalan massa', [
    factItem('Dalam reaksi kimia tertutup, jumlah atom tiap unsur sebelum dan sesudah reaksi…', 'tetap sama', ['selalu menjadi dua kali lipat', 'hilang seluruhnya', 'berubah menjadi unsur yang tidak terkait'], 'Persamaan reaksi setara mempertahankan jumlah atom setiap unsur.'),
    factItem('Pembakaran kayu merupakan contoh perubahan…', 'kimia', ['wujud yang dapat dibalik hanya dengan pendinginan', 'ukuran tanpa perubahan zat', 'bentuk tanpa reaksi'], 'Pembakaran menghasilkan zat baru seperti gas dan abu.'),
    factItem('Zat yang mempercepat reaksi tanpa habis digunakan disebut…', 'katalis', ['pelarut saja', 'produk utama', 'indikator waktu'], 'Katalis meningkatkan laju reaksi dan tidak habis secara keseluruhan.'),
    factItem('Ketika garam larut dalam air, campuran yang terbentuk adalah…', 'larutan', ['unsur baru', 'gas murni', 'logam padat'], 'Garam terdispersi merata dalam air membentuk larutan.'),
  ], ['reaksi', 'kekekalan massa', 'katalis']),
];

const geographyFamilies = [
  family('geography-map-scale', 'Peta dan skala', (context, familyRef) => {
    const actualKm = int(context.rng, 2, context.difficulty === 'hard' ? 45 : 20); const denominator = pick([50000, 100000, 200000], context.rng);
    const cmOnMap = actualKm * 100000 / denominator;
    return mathQuestion(familyRef, context, `Pada peta berskala 1:${denominator}, jarak dua tempat adalah ${cmOnMap} cm. Berapa jarak sebenarnya dalam kilometer?`, actualKm, `Jarak sebenarnya = ${cmOnMap} × ${denominator} cm = ${actualKm * 100000} cm = ${actualKm} km.`, Math.max(1, Math.floor(actualKm / 3)));
  }, ['peta', 'skala', 'jarak']),
  staticFamily('geography-earth', 'Bumi dan lingkungan', [
    factItem('Garis khayal yang membagi Bumi menjadi belahan utara dan selatan adalah…', 'garis khatulistiwa', ['garis tanggal internasional', 'garis bujur utama', 'garis balik utara'], 'Khatulistiwa berada pada lintang 0°.'),
    factItem('Alat yang digunakan untuk menunjukkan arah mata angin adalah…', 'kompas', ['barometer', 'termometer', 'higrometer'], 'Kompas menunjukkan arah berdasarkan medan magnet Bumi.'),
    factItem('Peristiwa perubahan air cair menjadi uap disebut…', 'penguapan', ['kondensasi', 'infiltrasi', 'presipitasi'], 'Penguapan mengubah air cair menjadi uap air.'),
    factItem('Kumpulan garis tinggi yang berdekatan pada peta topografi biasanya menunjukkan…', 'lereng yang curam', ['dataran selalu tanpa relief', 'sungai yang mengalir ke utara saja', 'batas administrasi pasti'], 'Garis kontur rapat menunjukkan perubahan ketinggian yang besar dalam jarak pendek.'),
  ], ['bumi', 'lingkungan', 'peta', 'cuaca']),
  staticFamily('geography-human', 'Geografi manusia dan sumber daya', [
    factItem('Perpindahan penduduk dari desa ke kota disebut…', 'urbanisasi', ['transmigrasi antarnegara', 'evaporasi', 'abrasi'], 'Urbanisasi adalah perpindahan penduduk menuju kawasan perkotaan.'),
    factItem('Pemanfaatan sumber daya yang dapat diperbarui secara bijak bertujuan…', 'menjaga ketersediaan dan mengurangi kerusakan lingkungan', ['menghabiskan seluruh persediaan secepatnya', 'menghilangkan kebutuhan pengelolaan', 'mengubah sumber daya menjadi tidak terbatas'], 'Pengelolaan bijak menjaga keberlanjutan sumber daya dan lingkungan.'),
    factItem('Peta tematik menampilkan…', 'satu atau beberapa tema tertentu', ['semua informasi tanpa tujuan', 'hanya foto udara tanpa keterangan', 'teks tanpa simbol'], 'Peta tematik menonjolkan tema, misalnya kepadatan penduduk.'),
    factItem('Curah hujan tinggi di suatu wilayah dapat memengaruhi…', 'ketersediaan air dan risiko banjir', ['jumlah garis lintang Bumi', 'panjang hari di seluruh planet', 'jumlah benua'], 'Curah hujan berdampak pada sumber air dan potensi banjir.'),
  ], ['penduduk', 'sumber daya', 'wilayah']),
];
const historyFamilies = [
  staticFamily('history-sources', 'Sumber sejarah', [
    factItem('Surat pribadi yang dibuat pada masa peristiwa berlangsung dapat menjadi…', 'sumber primer', ['sumber sekunder yang selalu ditulis jauh sesudahnya', 'mitos tanpa nilai sejarah', 'daftar pustaka modern'], 'Sumber primer berasal dari masa atau pelaku yang dekat dengan peristiwa.'),
    factItem('Tujuan membandingkan beberapa sumber sejarah adalah…', 'memeriksa kesesuaian informasi dan sudut pandang', ['menghapus semua perbedaan pendapat', 'memastikan satu sumber selalu benar', 'menghindari konteks waktu'], 'Perbandingan sumber membantu menguji bukti serta bias.'),
    factItem('Urutan waktu peristiwa dalam sejarah disebut…', 'kronologi', ['topografi', 'demografi', 'biografi fiksi'], 'Kronologi menyusun kejadian berdasarkan urutan waktu.'),
    factItem('Penafsiran sejarah sebaiknya didukung oleh…', 'bukti dan konteks yang dapat diperiksa', ['dugaan tanpa sumber', 'satu cerita tanpa pertanyaan', 'pendapat yang tidak relevan'], 'Penafsiran sejarah harus merujuk bukti dan konteks.'),
  ], ['sejarah', 'sumber primer', 'kronologi', 'bukti']),
  staticFamily('history-change', 'Perubahan dan kesinambungan', [
    factItem('Perubahan sosial yang terjadi secara bertahap dalam waktu panjang disebut…', 'evolusi', ['revolusi mendadak', 'stagnasi mutlak', 'migrasi harian'], 'Evolusi menggambarkan perubahan bertahap.'),
    factItem('Ketika menilai sebab suatu peristiwa, sejarawan perlu…', 'membandingkan berbagai faktor dan bukti', ['menganggap satu sebab pasti menjelaskan semuanya', 'mengabaikan urutan waktu', 'menggunakan informasi masa kini saja'], 'Peristiwa sejarah biasanya dipengaruhi lebih dari satu faktor.'),
    factItem('Kesinambungan dalam sejarah berarti…', 'sebagian pola atau praktik tetap berlangsung dari masa ke masa', ['semua hal selalu berubah serentak', 'tidak pernah ada hubungan antarmasa', 'setiap sumber sama persis'], 'Kesinambungan menunjukkan unsur yang bertahan meski terjadi perubahan.'),
    factItem('Kritik sumber sejarah dilakukan untuk menilai…', 'keaslian, asal-usul, isi, dan konteks sumber', ['warna sampul saja', 'panjang judul tanpa isi', 'popularitas penulis di media sosial'], 'Kritik sumber membantu menilai keandalan dan konteks bukti.'),
  ], ['perubahan', 'kesinambungan', 'sebab', 'akibat']),
  staticFamily('history-indonesia', 'Sejarah Indonesia dan kebangsaan', [
    factItem('Peristiwa Proklamasi Kemerdekaan Indonesia berlangsung pada…', '17 Agustus 1945', ['20 Mei 1908', '28 Oktober 1928', '10 November 1945'], 'Proklamasi Kemerdekaan Indonesia dibacakan pada 17 Agustus 1945.'),
    factItem('Sumpah Pemuda pada 1928 menegaskan cita-cita…', 'satu tanah air, satu bangsa, dan satu bahasa persatuan', ['menghapus seluruh kebudayaan daerah', 'membentuk satu kerajaan baru', 'mengganti semua bahasa daerah seketika'], 'Sumpah Pemuda menekankan persatuan tanah air, bangsa, dan bahasa Indonesia.'),
    factItem('Organisasi Budi Utomo berdiri pada tahun…', '1908', ['1928', '1945', '1965'], 'Budi Utomo berdiri pada 20 Mei 1908.'),
    factItem('Salah satu cara belajar sejarah yang bertanggung jawab adalah…', 'memeriksa sumber dan membedakan fakta dari tafsir', ['meneruskan kabar tanpa memeriksa', 'menghapus semua catatan yang berbeda', 'mengubah tanggal agar mudah diingat'], 'Pembelajaran sejarah perlu memeriksa sumber dan menandai interpretasi.'),
  ], ['Indonesia', 'kemerdekaan', 'kebangsaan']),
];
const economyFamilies = [
  family('economics-percent', 'Persentase dan data ekonomi', (context, familyRef) => {
    const price = int(context.rng, 20, 150) * 1000; const percent = pick([5, 10, 15, 20, 25], context.rng);
    const answer = price * percent / 100;
    return mathQuestion(familyRef, context, `Harga barang Rp${price.toLocaleString('id-ID')} mendapat potongan ${percent}%. Berapa besar potongannya?`, answer, `Potongan = ${percent}% × Rp${price.toLocaleString('id-ID')} = Rp${answer.toLocaleString('id-ID')}.`, Math.max(1000, Math.floor(answer / 10)));
  }, ['harga', 'persentase', 'potongan']),
  staticFamily('economics-basic', 'Kebutuhan, pilihan, dan biaya peluang', [
    factItem('Biaya peluang adalah…', 'nilai pilihan terbaik yang dilepas saat memilih alternatif lain', ['seluruh uang yang dimiliki seseorang', 'harga tetap untuk semua barang', 'pajak yang selalu dibayar dua kali'], 'Biaya peluang mengukur nilai alternatif terbaik yang tidak dipilih.'),
    factItem('Jika permintaan meningkat sementara faktor lain tetap, tekanan terhadap harga cenderung…', 'naik', ['selalu menjadi nol', 'turun tanpa batas', 'tidak mungkin berubah'], 'Dengan penawaran tetap, kenaikan permintaan cenderung memberi tekanan naik pada harga.'),
    factItem('Seseorang menyisihkan sebagian uang saku untuk kebutuhan minggu depan. Tindakan itu mencerminkan…', 'perencanaan konsumsi dan tabungan', ['produksi barang modal', 'penghapusan kelangkaan', 'penetapan harga pasar nasional'], 'Menyisihkan uang untuk kebutuhan nanti adalah bentuk perencanaan dan tabungan.'),
    factItem('Kelangkaan terjadi karena…', 'sumber daya terbatas dibandingkan kebutuhan dan keinginan', ['semua barang tersedia tanpa batas', 'tidak ada pilihan yang harus dibuat', 'harga selalu sama'], 'Kelangkaan mendorong individu dan masyarakat menentukan prioritas.'),
  ], ['biaya peluang', 'kelangkaan', 'permintaan', 'tabungan']),
  staticFamily('economics-markets', 'Pasar dan kegiatan ekonomi', [
    factItem('Kegiatan mengubah bahan baku menjadi barang yang lebih berguna disebut…', 'produksi', ['konsumsi', 'distribusi', 'tabungan'], 'Produksi menghasilkan atau menambah nilai guna barang dan jasa.'),
    factItem('Kegiatan menyalurkan barang dari produsen kepada konsumen disebut…', 'distribusi', ['konsumsi', 'depresiasi', 'investasi pasif'], 'Distribusi menyalurkan barang dan jasa kepada pengguna.'),
    factItem('Rumah tangga yang membeli dan memakai barang berperan sebagai…', 'konsumen', ['produsen tunggal', 'bank sentral', 'lembaga audit'], 'Konsumen menggunakan barang atau jasa untuk memenuhi kebutuhan.'),
    factItem('Harga keseimbangan pasar terbentuk ketika…', 'jumlah yang diminta sama dengan jumlah yang ditawarkan', ['semua penjual menetapkan harga nol', 'tidak ada pembeli', 'stok selalu berlebih tanpa batas'], 'Keseimbangan terjadi saat kuantitas permintaan dan penawaran bertemu.'),
  ], ['pasar', 'produksi', 'distribusi', 'konsumsi']),
];
const sociologyFamilies = [
  staticFamily('sociology-interaction', 'Interaksi sosial', [
    factItem('Dua kelompok berdiskusi untuk menyepakati jadwal kegiatan. Ini merupakan contoh…', 'interaksi sosial', ['isolasi fisik tanpa komunikasi', 'perubahan iklim', 'produksi massal'], 'Komunikasi dan hubungan timbal balik membentuk interaksi sosial.'),
    factItem('Kerja sama dalam kelompok dapat berjalan baik jika anggota…', 'berkomunikasi dan menyepakati tujuan', ['menyembunyikan semua informasi', 'mengabaikan pembagian peran', 'menolak mendengarkan satu sama lain'], 'Kerja sama memerlukan komunikasi serta tujuan bersama.'),
    factItem('Proses seseorang mempelajari nilai dan norma masyarakat disebut…', 'sosialisasi', ['urbanisasi', 'industrialisasi', 'evaporasi'], 'Sosialisasi membantu seseorang memahami nilai dan norma sosial.'),
    factItem('Ketika dua pihak mencari jalan tengah atas perbedaan, mereka melakukan…', 'akomodasi', ['kompetisi tanpa aturan', 'isolasi permanen', 'disorganisasi yang disengaja'], 'Akomodasi merupakan upaya meredakan atau menyesuaikan pertentangan.'),
  ], ['interaksi', 'kerja sama', 'sosialisasi', 'akomodasi']),
  staticFamily('sociology-norms', 'Nilai, norma, dan lembaga sosial', [
    factItem('Aturan antre membantu masyarakat untuk…', 'menjaga keteraturan dan perlakuan yang adil', ['menghilangkan semua perbedaan', 'membatasi komunikasi selamanya', 'menentukan cuaca'], 'Norma antre mengatur perilaku agar layanan tertib.'),
    factItem('Keluarga, sekolah, dan masyarakat merupakan contoh…', 'lingkungan atau lembaga sosialisasi', ['sumber daya alam', 'bentuk cuaca', 'jenis pasar modal'], 'Keluarga dan sekolah membantu proses sosialisasi.'),
    factItem('Nilai sosial adalah…', 'gagasan tentang hal yang dianggap penting atau baik oleh kelompok', ['jumlah penduduk dalam peta', 'harga sebuah barang saja', 'urutan kejadian alam'], 'Nilai sosial menjadi ukuran bersama tentang hal yang dianggap penting.'),
    factItem('Sanksi sosial dapat berfungsi untuk…', 'mendorong kepatuhan terhadap norma', ['mengubah fakta sejarah', 'menghapus seluruh lembaga', 'memastikan semua orang berpikir sama'], 'Sanksi memberi konsekuensi yang dapat menjaga norma sosial.'),
  ], ['nilai', 'norma', 'lembaga', 'sosialisasi']),
  staticFamily('sociology-change', 'Perubahan sosial dan keberagaman', [
    factItem('Sikap yang tepat saat berdiskusi dengan orang berbeda latar adalah…', 'mendengarkan dan menanggapi dengan hormat', ['menganggap kelompok lain selalu salah', 'menolak semua percakapan', 'menyebarkan identitas pribadi mereka'], 'Sikap saling menghormati mendukung interaksi yang aman dan inklusif.'),
    factItem('Perubahan sosial dapat dipengaruhi oleh…', 'teknologi, pendidikan, dan perubahan kebutuhan masyarakat', ['satu faktor yang tidak pernah berubah', 'warna pakaian seseorang saja', 'jumlah huruf dalam nama kota'], 'Perubahan sosial dapat dipicu beberapa faktor yang saling berhubungan.'),
    factItem('Contoh mobilitas sosial adalah…', 'perubahan posisi atau status sosial seseorang', ['perubahan cuaca harian', 'pergantian siang menjadi malam', 'perpindahan air menjadi uap'], 'Mobilitas sosial berkaitan dengan perubahan posisi dalam struktur sosial.'),
    factItem('Keberagaman dapat menjadi kekuatan ketika masyarakat…', 'membangun kerja sama dan menghargai perbedaan', ['mewajibkan semua orang memiliki kebiasaan sama', 'membatasi hak satu kelompok', 'menolak dialog'], 'Penghargaan dan kerja sama membantu masyarakat memanfaatkan keberagaman.'),
  ], ['perubahan sosial', 'keberagaman', 'mobilitas']),
];
const pancasilaFamilies = [
  staticFamily('civics-values', 'Nilai Pancasila dalam kehidupan', [
    factItem('Warga kelas bermusyawarah agar semua anggota mendapat kesempatan berbicara. Nilai yang paling tampak adalah…', 'menghargai musyawarah dan suara bersama', ['memaksakan kehendak satu orang', 'mengabaikan pendapat anggota', 'menolak aturan kelompok'], 'Musyawarah mendorong keputusan yang melibatkan peserta secara bertanggung jawab.'),
    factItem('{name} melihat teman kesulitan membawa perlengkapan. Tindakan yang mencerminkan kepedulian dan kemanusiaan adalah…', 'menawarkan bantuan dengan tetap menghormati kebutuhannya', ['menertawakan dan merekamnya', 'mengambil barang tanpa izin', 'menyebarkan cerita tanpa persetujuan'], 'Membantu dengan hormat mencerminkan kepedulian terhadap sesama.'),
    factItem('Dalam proyek kelompok, tugas dibagi secara seimbang dan hasilnya digunakan bersama. Sikap tersebut mencerminkan…', 'kerja sama dan keadilan', ['diskriminasi', 'pemaksaan', 'ketidakpedulian'], 'Pembagian tugas dan manfaat yang adil mendukung kerja sama.'),
    factItem('Menghormati teman yang berbeda kebiasaan beribadah merupakan sikap…', 'toleran dan menghargai keyakinan', ['memaksa semua orang sama', 'menyebarkan data pribadi', 'menghalangi kegiatan belajar'], 'Penghormatan terhadap perbedaan mendukung kehidupan bersama yang damai.'),
  ], ['Pancasila', 'musyawarah', 'keadilan', 'toleransi']),
  staticFamily('civics-rights', 'Hak, kewajiban, dan aturan', [
    factItem('Menggunakan fasilitas sekolah lalu merapikannya kembali merupakan contoh…', 'menjalankan tanggung jawab bersama', ['mengambil hak orang lain', 'menghindari kewajiban', 'menghapus aturan'], 'Menjaga fasilitas bersama merupakan tanggung jawab pengguna.'),
    factItem('Aturan dibuat dalam kelompok belajar agar…', 'hak dan tanggung jawab anggota lebih jelas', ['satu orang dapat menguasai semua keputusan', 'anggota tidak boleh bertanya', 'informasi selalu dirahasiakan'], 'Aturan yang disepakati membantu kelompok bekerja tertib dan adil.'),
    factItem('Sebelum membagikan foto teman di grup publik, tindakan yang tepat adalah…', 'meminta izin terlebih dahulu', ['mengunggahnya tanpa bertanya', 'mencantumkan alamat rumahnya', 'mengubah foto agar memalukan'], 'Meminta persetujuan membantu menghormati privasi orang lain.'),
    factItem('Jika tidak setuju dengan keputusan kelompok, langkah yang bertanggung jawab adalah…', 'menjelaskan alasan dengan sopan dan mengikuti proses yang disepakati', ['merusak pekerjaan kelompok', 'menyebarkan hinaan', 'menghapus catatan anggota lain'], 'Perbedaan pendapat dapat disampaikan tanpa melanggar hak orang lain.'),
  ], ['hak', 'kewajiban', 'aturan', 'privasi']),
  staticFamily('civics-community', 'Kebinekaan dan partisipasi warga', [
    factItem('Kegiatan kerja bakti yang direncanakan warga secara sukarela menunjukkan…', 'partisipasi dalam kehidupan bersama', ['larangan bekerja sama', 'kegiatan ekonomi tertutup', 'penghapusan hak warga'], 'Warga ikut merawat lingkungan melalui kegiatan bersama.'),
    factItem('Informasi publik tentang kegiatan warga sebaiknya…', 'jelas, dapat diperiksa, dan tidak membocorkan data sensitif', ['memuat kata sandi semua peserta', 'mengandung kabar yang belum dicek', 'menyebarkan alamat pribadi tanpa izin'], 'Informasi yang jelas dan aman menjaga kepercayaan serta privasi.'),
    factItem('Perbedaan pendapat dalam masyarakat paling baik dikelola melalui…', 'dialog yang menghormati hak setiap pihak', ['ancaman terhadap pihak lain', 'larangan berbicara untuk kelompok tertentu', 'penyebaran informasi palsu'], 'Dialog membantu mencari penyelesaian tanpa menghilangkan martabat pihak lain.'),
    factItem('Pemilihan pengurus kelas yang memberi kesempatan setara adalah contoh…', 'partisipasi dan prosedur yang adil', ['pengambilan keputusan rahasia tanpa aturan', 'penghapusan tanggung jawab', 'pembatasan hak anggota'], 'Kesempatan berpartisipasi dan aturan yang adil merupakan unsur proses demokratis.'),
  ], ['kebinekaan', 'partisipasi', 'demokrasi']),
];
const religionFamilies = [
  staticFamily('religion-ethics', 'Nilai moral dan tanggung jawab', [
    factItem('Saat menemukan barang milik teman, tindakan yang bertanggung jawab adalah…', 'berusaha mengembalikannya kepada pemilik', ['menyimpan tanpa memberi tahu', 'menjualnya diam-diam', 'menyebarkan data pemilik'], 'Menjaga amanah dan mengembalikan barang menghormati hak orang lain.'),
    factItem('Menghargai teman yang berbeda keyakinan berarti…', 'bersikap hormat tanpa memaksakan kepercayaan', ['memaksa teman mengikuti ibadah kita', 'menghina praktik orang lain', 'menghalangi teman belajar'], 'Penghormatan dan kebebasan berkeyakinan merupakan sikap hidup bersama yang damai.'),
    factItem('Jika melakukan kesalahan, langkah awal yang baik adalah…', 'mengakui dampak, meminta maaf, dan memperbaiki jika mungkin', ['menyalahkan orang lain', 'menyembunyikan dampak', 'mengulangi tindakan yang sama'], 'Tanggung jawab mencakup pengakuan dan upaya perbaikan.'),
    factItem('Menjaga janji yang sudah disepakati merupakan contoh…', 'integritas dan amanah', ['pemborosan', 'ketidakpedulian', 'penghindaran tugas'], 'Menepati kesepakatan menunjukkan integritas dan tanggung jawab.'),
  ], ['etika', 'amanah', 'tanggung jawab', 'toleransi']),
  staticFamily('religion-community', 'Kepedulian dan kehidupan bersama', [
    factItem('Ketika teman membutuhkan dukungan, respons yang tepat adalah…', 'mendengarkan dan membantu dengan cara yang aman', ['menyebarkan ceritanya tanpa izin', 'meremehkan perasaannya', 'memaksakan bantuan yang tidak diinginkan'], 'Kepedulian menghormati kebutuhan, batas, dan privasi orang lain.'),
    factItem('Bersikap adil dalam pembagian tugas berarti…', 'membagi beban secara wajar dan memperhatikan kemampuan', ['memberi semua tugas kepada satu orang', 'mengutamakan teman tertentu tanpa alasan', 'tidak mencatat kesepakatan'], 'Keadilan mempertimbangkan hak dan tanggung jawab setiap anggota.'),
    factItem('Perbedaan tradisi dalam masyarakat sebaiknya disikapi dengan…', 'rasa ingin tahu dan penghormatan', ['ejekan dan prasangka', 'larangan berteman', 'penyebaran stereotip'], 'Rasa hormat membantu mencegah prasangka dan konflik.'),
    factItem('Menolong tanpa mengharapkan pujian menunjukkan…', 'kepedulian yang tulus', ['persaingan yang tidak sehat', 'pengabaian tanggung jawab', 'ketidakjujuran'], 'Kepedulian berfokus pada kebutuhan orang lain, bukan hanya pengakuan.'),
  ], ['kepedulian', 'keadilan', 'kerukunan']),
  staticFamily('religion-reflection', 'Refleksi dan kebiasaan baik', [
    factItem('Refleksi setelah belajar membantu seseorang untuk…', 'mengenali hal yang dipahami dan yang masih perlu dilatih', ['menghindari semua pertanyaan', 'menghapus tujuan belajar', 'memastikan tidak pernah salah'], 'Refleksi membantu merencanakan langkah belajar berikutnya.'),
    factItem('Kebiasaan bersyukur dan menjaga lingkungan dapat ditunjukkan dengan…', 'merawat fasilitas dan mengurangi pemborosan', ['merusak barang bersama', 'membuang sampah sembarangan', 'mengambil sumber daya tanpa batas'], 'Merawat lingkungan merupakan tindakan konkret menghargai sumber daya.'),
    factItem('Ketika menerima informasi yang belum pasti, sikap bijak adalah…', 'memeriksa sumber sebelum menyebarkannya', ['langsung meneruskan kepada semua orang', 'menambah cerita agar menarik', 'menghapus nama sumber'], 'Memeriksa informasi mengurangi penyebaran kabar keliru.'),
    factItem('Menerima masukan dengan rendah hati dapat membantu…', 'memperbaiki tindakan dan pemahaman', ['menghentikan semua pembelajaran', 'menyalahkan pemberi masukan', 'mengabaikan fakta'], 'Masukan yang ditimbang dengan baik dapat menjadi sarana belajar.'),
  ], ['refleksi', 'kebiasaan', 'informasi']),
];
const sportsFamilies = [
  staticFamily('sports-safety', 'Keselamatan dan pemanasan', [
    factItem('Sebelum olahraga intens, pemanasan ringan membantu…', 'menyiapkan tubuh untuk bergerak', ['menghilangkan kebutuhan istirahat', 'membuat cedera mustahil terjadi', 'menggantikan semua latihan'], 'Pemanasan membantu tubuh beralih secara bertahap ke aktivitas fisik.'),
    factItem('Jika merasa pusing saat berolahraga, tindakan yang aman adalah…', 'berhenti, beristirahat, dan memberi tahu pendamping', ['memaksa melanjutkan dengan lebih cepat', 'menahan napas', 'menyembunyikan gejala'], 'Pusing perlu ditanggapi dengan menghentikan aktivitas dan mencari bantuan.'),
    factItem('Alat pelindung saat berolahraga sebaiknya…', 'sesuai jenis aktivitas dan digunakan dengan benar', ['dipakai hanya untuk hiasan', 'selalu dibagi tanpa dibersihkan', 'diganti dengan aksesori longgar'], 'Perlengkapan yang sesuai membantu mengurangi risiko cedera.'),
    factItem('Pendinginan setelah aktivitas dapat membantu…', 'menurunkan intensitas gerak secara bertahap', ['menghapus kebutuhan cairan', 'membuat tubuh langsung pulih total', 'menambah beban tanpa tujuan'], 'Pendinginan menutup sesi dengan penurunan aktivitas secara bertahap.'),
  ], ['keselamatan', 'pemanasan', 'pendinginan']),
  staticFamily('sports-fitness', 'Kebugaran dan gerak', [
    factItem('Latihan daya tahan jantung dan paru yang sesuai dapat berupa…', 'jalan cepat dengan intensitas yang aman', ['duduk diam sepanjang sesi', 'mengangkat beban di atas kemampuan', 'menahan napas saat bergerak'], 'Aktivitas aerobik seperti jalan cepat melatih daya tahan bila dilakukan sesuai kemampuan.'),
    factItem('Latihan kekuatan sebaiknya dilakukan dengan…', 'teknik yang benar dan beban sesuai kemampuan', ['beban maksimal tanpa pemanasan', 'gerakan yang menyakitkan', 'mengabaikan instruksi keselamatan'], 'Teknik dan beban yang sesuai membantu latihan lebih aman.'),
    factItem('Fleksibilitas berkaitan dengan…', 'rentang gerak sendi dan otot', ['jumlah kalori dalam minuman', 'kecepatan membaca', 'daya ingat jangka panjang saja'], 'Fleksibilitas adalah kemampuan bergerak melalui rentang gerak tertentu.'),
    factItem('Istirahat teratur penting karena…', 'tubuh memerlukan waktu pemulihan', ['latihan hanya berguna jika tanpa jeda', 'tidur tidak berkaitan dengan pemulihan', 'semua orang memiliki kapasitas yang sama'], 'Pemulihan merupakan bagian dari program aktivitas fisik yang seimbang.'),
  ], ['kebugaran', 'daya tahan', 'kekuatan']),
  staticFamily('sports-health', 'Hidrasi dan kebiasaan sehat', [
    factItem('Saat beraktivitas fisik, kebutuhan cairan sebaiknya…', 'disesuaikan dengan durasi, kondisi, dan rasa haus', ['selalu dihindari', 'sama untuk semua orang tanpa pengecualian', 'diganti seluruhnya dengan minuman berkafein'], 'Kebutuhan cairan bervariasi menurut aktivitas dan keadaan individu.'),
    factItem('Perlengkapan olahraga bersama perlu…', 'dibersihkan dan digunakan sesuai petunjuk', ['dibiarkan basah dalam tas tertutup', 'dipakai bergantian tanpa kebersihan', 'dibuang setelah satu kali digunakan'], 'Kebersihan perlengkapan membantu mengurangi risiko penularan dan kerusakan.'),
    factItem('Pola aktivitas yang sehat mencakup…', 'gerak, istirahat, dan pemulihan yang seimbang', ['latihan berat terus-menerus', 'menghindari semua bentuk gerak', 'mengabaikan sinyal tubuh'], 'Keseimbangan latihan dan pemulihan penting bagi kesehatan.'),
    factItem('Tujuan utama aturan permainan adalah…', 'menjaga keselamatan dan keadilan bermain', ['membuat satu tim selalu menang', 'menghapus sportivitas', 'menghalangi peserta memahami permainan'], 'Aturan memberi batas yang membantu permainan berlangsung adil dan aman.'),
  ], ['hidrasi', 'kebiasaan sehat', 'aturan permainan']),
];

const utbkReasoning = [
  staticFamily('utbk-deduction', 'Deduksi dan kesimpulan', [
    factItem('Semua peserta lokakarya membawa kartu. Rina adalah peserta lokakarya. Kesimpulan yang pasti benar adalah…', 'Rina membawa kartu.', ['Rina menjadi pengajar.', 'Semua pemilik kartu mengikuti lokakarya.', 'Rina membawa dua kartu.'], 'Pernyataan umum berlaku pada Rina karena ia termasuk peserta lokakarya.'),
    factItem('Jika hujan, latihan dipindah ke aula. Hari ini hujan. Kesimpulan logisnya…', 'latihan dipindah ke aula', ['latihan pasti dibatalkan', 'aula sedang hujan', 'tidak ada peserta yang datang'], 'Aturan menyatakan latihan pindah ke aula ketika hujan.'),
    factItem('Tidak ada buku di rak biru yang dipinjam. Buku X berada di rak biru. Maka…', 'buku X tidak dipinjam', ['buku X pasti baru', 'semua buku di rak lain dipinjam', 'buku X berwarna biru'], 'Buku X termasuk kelompok yang tidak dipinjam.'),
    factItem('Sebagian anggota klub membaca novel. Semua anggota klub mengikuti pertemuan. Kesimpulan yang tepat adalah…', 'sebagian pembaca novel mengikuti pertemuan', ['semua peserta pertemuan membaca novel', 'tidak ada pembaca novel di klub', 'semua novel dibaca anggota klub'], 'Anggota yang membaca novel termasuk kelompok yang mengikuti pertemuan.'),
  ], ['deduksi', 'silogisme', 'kesimpulan']),
  family('utbk-number-pattern', 'Pola bilangan', (context, familyRef) => {
    const step = int(context.rng, 3, context.difficulty === 'hard' ? 17 : 9); const start = int(context.rng, 2, 30); const a = start; const b = a + step; const c = b + step; const answer = c + step;
    return mathQuestion(familyRef, context, `Perhatikan pola ${a}, ${b}, ${c}, … Angka berikutnya adalah…`, answer, `Setiap suku bertambah ${step}; ${c} + ${step} = ${answer}.`, Math.max(1, Math.floor(step / 2)));
  }, ['pola', 'bilangan', 'deret']),
  staticFamily('utbk-argument', 'Evaluasi argumen', [
    factItem('Sebuah survei hanya menanyai 12 anggota klub, lalu menyimpulkan semua siswa menyukai kegiatan itu. Kelemahan utama simpulan tersebut adalah…', 'sampelnya kecil dan tidak mewakili semua siswa', ['survei menggunakan pertanyaan', 'simpulan selalu harus berupa angka', 'kegiatan tidak memiliki nama'], 'Sampel kecil dari satu klub tidak cukup mewakili seluruh siswa.'),
    factItem('Untuk mendukung klaim bahwa program membaca meningkatkan pemahaman, bukti yang paling relevan adalah…', 'perbandingan hasil ukur pemahaman yang dirancang dengan baik', ['jumlah poster yang dicetak', 'warna sampul buku', 'pendapat satu orang tanpa konteks'], 'Klaim perlu dibandingkan dengan ukuran pemahaman yang relevan dan metode yang jelas.'),
    factItem('Seseorang berpendapat “produk ini paling disukai karena saya menyukainya.” Masalah utamanya adalah…', 'pengalaman pribadi tidak cukup mewakili semua pelanggan', ['produk tidak boleh disukai', 'semua pendapat pribadi salah', 'harga selalu menentukan selera'], 'Satu pengalaman pribadi bukan bukti yang mewakili populasi.'),
    factItem('Jika dua hal berubah bersamaan, hal itu saja belum membuktikan…', 'bahwa salah satunya menyebabkan yang lain', ['bahwa keduanya dapat diamati', 'bahwa data perlu diperiksa', 'bahwa hubungan mungkin ada'], 'Korelasi tidak otomatis membuktikan sebab-akibat.'),
  ], ['argumen', 'bukti', 'bias', 'sampel']),
];
const utbkReading = [
  staticFamily('utbk-reading-id', 'Literasi dan pemahaman bacaan', [
    factItem('Bacaan: “Pemerintah kota menambah jalur sepeda setelah mengumpulkan masukan warga dan mengevaluasi titik rawan. Uji coba dilakukan selama tiga bulan.” Simpulan paling didukung adalah…', 'kebijakan diuji dan dievaluasi dengan mempertimbangkan masukan warga', ['semua warga pasti bersepeda', 'jalur sepeda tidak pernah berubah', 'uji coba langsung menjadi kebijakan permanen'], 'Teks menyebut masukan, evaluasi, dan masa uji coba; tidak menyatakan hasil permanen.'),
    factItem('Bacaan: “Kebun sekolah memakai sisa daun sebagai kompos. Siswa mencatat pertumbuhan tanaman dan membandingkan petak yang diberi kompos dengan petak biasa.” Tujuan perbandingan itu adalah…', 'mengamati perbedaan pertumbuhan pada dua kondisi', ['membuktikan semua daun dapat dimakan', 'menghentikan pencatatan', 'menyamakan jenis tanaman tanpa pengukuran'], 'Dua petak dibandingkan untuk mengamati kemungkinan perbedaan pertumbuhan.'),
    factItem('Bacaan: “Sebagian pekerja memilih transportasi umum ketika jadwal dan rute lebih mudah diakses. Namun, pilihan itu berbeda menurut lokasi dan jam kerja.” Pernyataan yang paling sesuai adalah…', 'akses dan kondisi perjalanan dapat memengaruhi pilihan transportasi', ['semua pekerja selalu menggunakan satu moda', 'jam kerja tidak berhubungan dengan perjalanan', 'rute tidak perlu dipertimbangkan'], 'Teks menyebut akses, lokasi, dan jam kerja sebagai faktor.'),
    factItem('Bacaan: “Perpustakaan memperpanjang jam buka selama ujian, lalu meninjau jumlah pengunjung dan umpan balik sebelum menetapkan jadwal berikutnya.” Langkah perpustakaan menunjukkan…', 'keputusan diperbarui berdasarkan data dan masukan', ['jadwal ditetapkan tanpa evaluasi', 'semua pengunjung memiliki kebutuhan sama', 'umpan balik tidak pernah digunakan'], 'Jumlah kunjungan dan umpan balik ditinjau sebelum mengambil keputusan.'),
  ], ['literasi', 'bacaan', 'simpulan', 'informasi']),
  staticFamily('utbk-writing', 'Struktur kalimat dan penulisan', [
    factItem('Kalimat yang paling efektif untuk laporan adalah…', 'Hasil pengamatan menunjukkan suhu meningkat pada siang hari.', ['Adalah merupakan hasil pengamatan yang menunjukkan bahwa suhu mengalami peningkatan.', 'Hasil pengamatan-pengamatan menunjukkan suhu yang meningkat naik.', 'Pada siang hari suhu adalah merupakan meningkat.'], 'Kalimat efektif menyampaikan informasi secara ringkas dan tidak mengulang makna.'),
    factItem('Dalam paragraf argumentasi, fungsi bukti adalah…', 'mendukung alasan untuk suatu klaim', ['menggantikan semua penjelasan', 'membuat klaim tidak dapat diperiksa', 'mengubah topik tanpa hubungan'], 'Bukti yang relevan memperkuat alasan yang mendukung klaim.'),
    factItem('Agar gagasan utama paragraf mudah dikenali, penulis sebaiknya…', 'menyusun kalimat pendukung yang berkaitan dengan gagasan utama', ['mencampur banyak topik tanpa hubungan', 'menghapus konteks', 'mengulang satu kalimat tanpa informasi'], 'Kalimat pendukung harus menjelaskan atau memberi bukti untuk gagasan utama.'),
    factItem('Sebelum mengutip data dari laporan, penulis sebaiknya…', 'memeriksa sumber, konteks, dan cara pengukuran', ['memotong angka tanpa satuan', 'menghapus nama sumber', 'menganggap semua angka setara'], 'Konteks dan sumber diperlukan agar data digunakan dengan tepat.'),
  ], ['penulisan', 'kalimat efektif', 'argumen', 'bukti']),
];
const utbkQuant = [
  ...[mathAddition, mathPercent, mathRatio, mathLinear, mathMean, mathProbability],
  family('utbk-data-interpretation', 'Interpretasi data kuantitatif', (context, familyRef) => {
    const first = int(context.rng, 20, 90); const second = first + int(context.rng, 5, 40); const difference = second - first;
    return mathQuestion(familyRef, context, `Jumlah peserta naik dari ${first} menjadi ${second}. Berapa kenaikannya?`, difference, `Kenaikan = ${second} − ${first} = ${difference} peserta.`, Math.max(1, Math.floor(difference / 3)));
  }, ['data', 'selisih', 'grafik']),
];

const universityAccounting = [
  family('uni-accounting-equation', 'Persamaan dasar akuntansi', (context, familyRef) => {
    const liabilities = int(context.rng, 5, 80) * 100000; const equity = int(context.rng, 8, 120) * 100000; const assets = liabilities + equity;
    return mathQuestion(familyRef, context, `Jika liabilitas usaha Rp${liabilities.toLocaleString('id-ID')} dan ekuitas Rp${equity.toLocaleString('id-ID')}, berapa total aset menurut persamaan akuntansi?`, assets, `Aset = liabilitas + ekuitas = Rp${liabilities.toLocaleString('id-ID')} + Rp${equity.toLocaleString('id-ID')} = Rp${assets.toLocaleString('id-ID')}.`, 100000);
  }, ['aset', 'liabilitas', 'ekuitas']),
  staticFamily('uni-accounting-journal', 'Pencatatan transaksi', [
    factItem('Usaha menerima pembayaran tunai dari pelanggan atas jasa yang sudah diberikan. Akun yang bertambah adalah…', 'kas dan pendapatan jasa', ['beban dan utang usaha', 'piutang dan persediaan saja', 'modal disetor dan beban dibayar di muka'], 'Penerimaan kas menambah kas dan pengakuan jasa menambah pendapatan.'),
    factItem('Perusahaan membayar beban listrik secara tunai. Pencatatan yang tepat adalah…', 'debit beban listrik, kredit kas', ['debit kas, kredit beban listrik', 'debit utang, kredit pendapatan', 'debit persediaan, kredit modal'], 'Beban bertambah di debit dan kas berkurang di kredit.'),
    factItem('Tujuan neraca saldo dalam siklus akuntansi adalah…', 'memeriksa kesamaan total debit dan kredit', ['menghitung semua penjualan masa depan', 'menggantikan laporan arus kas', 'menetapkan harga pasar saham'], 'Neraca saldo membantu memeriksa keseimbangan saldo debit dan kredit.'),
    factItem('Pendapatan yang telah diperoleh tetapi belum diterima tunai umumnya dicatat sebagai…', 'piutang', ['utang dagang', 'prive', 'persediaan rusak'], 'Pendapatan yang belum diterima tunai menimbulkan hak tagih atau piutang.'),
  ], ['jurnal', 'debit', 'kredit', 'piutang']),
  staticFamily('uni-accounting-statements', 'Laporan keuangan', [
    factItem('Laporan laba rugi terutama menyajikan…', 'pendapatan dan beban selama periode tertentu', ['aset dan liabilitas pada satu tanggal saja', 'jumlah pemegang saham masa depan', 'daftar seluruh pemasok tanpa nilai'], 'Laporan laba rugi menunjukkan kinerja pendapatan dan beban selama periode.'),
    factItem('Laporan arus kas mengelompokkan arus kas menjadi aktivitas operasi, investasi, dan…', 'pendanaan', ['pemasaran', 'rekrutmen', 'produksi'], 'Klasifikasi utama arus kas adalah operasi, investasi, dan pendanaan.'),
    factItem('Aset lancar umumnya diharapkan dapat digunakan atau dicairkan dalam…', 'siklus operasi normal atau sekitar satu tahun', ['sepuluh tahun tanpa pengecualian', 'masa yang tidak terbatas saja', 'satu hari kalender selalu'], 'Aset lancar berkaitan dengan siklus operasi atau horizon jangka pendek.'),
    factItem('Mencocokkan saldo kas perusahaan dengan catatan bank dikenal sebagai…', 'rekonsiliasi bank', ['penyusutan garis lurus', 'analisis jabatan', 'konsolidasi pemasaran'], 'Rekonsiliasi bank menjelaskan perbedaan catatan kas dan rekening koran.'),
  ], ['laporan keuangan', 'arus kas', 'neraca']),
];
const universityBusiness = [
  staticFamily('uni-management-functions', 'Fungsi dan proses manajemen', [
    factItem('Menetapkan tujuan, indikator, dan langkah kerja sebelum kegiatan dimulai merupakan fungsi…', 'perencanaan', ['pengendalian saja', 'penghapusan aset', 'distribusi produk'], 'Perencanaan menetapkan tujuan dan cara mencapainya.'),
    factItem('Membagi pekerjaan, tanggung jawab, dan alur pelaporan termasuk…', 'pengorganisasian', ['segmentasi pasar saja', 'pencatatan jurnal', 'produksi massal'], 'Pengorganisasian mengatur sumber daya dan pembagian peran.'),
    factItem('Membandingkan hasil aktual dengan target untuk menemukan selisih adalah…', 'pengendalian', ['promosi', 'rekrutmen', 'pengemasan'], 'Pengendalian memantau kinerja dan melakukan koreksi bila diperlukan.'),
    factItem('Memberi arahan dan mendukung tim saat menjalankan rencana berkaitan dengan…', 'kepemimpinan', ['pembukuan saja', 'penyusutan aset', 'ekspor'], 'Kepemimpinan mengarahkan dan memotivasi orang untuk bekerja menuju tujuan.'),
  ], ['manajemen', 'perencanaan', 'organisasi', 'pengendalian']),
  staticFamily('uni-marketing', 'Pemasaran dan pelanggan', [
    factItem('Segmentasi pasar bertujuan untuk…', 'mengelompokkan calon pelanggan dengan kebutuhan atau karakteristik yang relevan', ['menyamakan kebutuhan semua orang', 'menghilangkan riset pelanggan', 'menetapkan satu harga untuk seluruh produk'], 'Segmentasi membantu memahami kelompok pelanggan yang berbeda.'),
    factItem('Proposisi nilai menjelaskan…', 'manfaat yang ditawarkan dan alasan relevansinya bagi pelanggan', ['seluruh data pribadi pembeli', 'biaya produksi tanpa konteks', 'jumlah pegawai perusahaan saja'], 'Proposisi nilai menyatakan manfaat utama bagi pelanggan sasaran.'),
    factItem('Ukuran konversi mengamati…', 'proporsi pengguna yang melakukan tindakan sasaran', ['jumlah warna pada logo', 'total jam rapat tanpa hasil', 'nama seluruh pesaing'], 'Konversi mengukur bagian audiens yang melakukan tindakan yang dituju.'),
    factItem('Sebelum menaikkan anggaran iklan, pemasar sebaiknya…', 'menilai hasil, biaya, dan kualitas pelanggan yang diperoleh', ['mengabaikan data kampanye', 'mengganti semua produk', 'menganggap jumlah suka sebagai laba'], 'Evaluasi biaya dan hasil membantu menentukan apakah kampanye layak diperbesar.'),
  ], ['pemasaran', 'segmentasi', 'proposisi nilai', 'konversi']),
  staticFamily('uni-operations', 'Operasi dan mutu', [
    factItem('Titik bottleneck dalam proses adalah…', 'langkah yang membatasi kapasitas alur keseluruhan', ['langkah dengan biaya nol', 'semua aktivitas pemasaran', 'produk yang sudah terjual'], 'Bottleneck membatasi throughput sistem.'),
    factItem('Pemeriksaan mutu di titik proses yang kritis membantu…', 'mendeteksi masalah sebelum produk diteruskan', ['menghilangkan kebutuhan standar', 'menjamin tidak ada variasi selamanya', 'menambah cacat tanpa tujuan'], 'Pemeriksaan lebih awal dapat mencegah masalah berlanjut.'),
    factItem('Persediaan pengaman digunakan untuk…', 'mengurangi risiko kehabisan stok saat permintaan atau pasokan berubah', ['mengganti seluruh catatan penjualan', 'menetapkan pajak perusahaan', 'membuat permintaan selalu tetap'], 'Persediaan pengaman memberi bantalan terhadap ketidakpastian.'),
    factItem('Waktu siklus proses mengukur…', 'lama waktu untuk menyelesaikan satu unit atau satu alur kerja', ['jumlah pelanggan yang berpendapat', 'nilai merek tanpa ukuran', 'persentase pajak saja'], 'Waktu siklus mengukur durasi proses.'),
  ], ['operasi', 'mutu', 'bottleneck', 'persediaan']),
];
const universityEconomics = [
  ...economyFamilies,
  staticFamily('uni-economics-elasticity', 'Elastisitas dan pasar', [
    factItem('Jika jumlah yang diminta berubah besar ketika harga berubah sedikit, permintaan disebut…', 'elastis', ['inelastis sempurna', 'tidak memiliki konsumen', 'selalu tetap'], 'Permintaan elastis menunjukkan sensitivitas kuantitas terhadap perubahan harga.'),
    factItem('Biaya marginal adalah…', 'tambahan biaya untuk menghasilkan satu unit tambahan', ['total pendapatan dari semua produk', 'biaya iklan masa lalu saja', 'harga jual yang ditentukan pesaing'], 'Biaya marginal mengukur perubahan biaya akibat tambahan satu unit output.'),
    factItem('Barang publik murni umumnya bersifat non-eksklusif dan…', 'non-rival', ['selalu langka karena satu orang memakainya', 'tidak memiliki manfaat', 'hanya diproduksi satu perusahaan'], 'Barang publik murni non-eksklusif dan non-rival.'),
    factItem('Inflasi mengacu pada…', 'kenaikan tingkat harga umum yang berkelanjutan', ['penurunan harga satu barang saja', 'kenaikan produksi satu perusahaan', 'perubahan satu kurs tanpa dampak lain'], 'Inflasi adalah kenaikan tingkat harga umum secara berkelanjutan.'),
  ], ['elastisitas', 'biaya marginal', 'inflasi']),
];
const universityComputing = [
  family('uni-computing-complexity', 'Algoritma dan kompleksitas', (context, familyRef) => {
    const n = int(context.rng, 8, 80); const linear = n; const quadratic = n * n;
    const chooseQuadratic = context.difficulty === 'hard' || safeRandom(context.rng) > 0.5;
    return mathQuestion(familyRef, context, chooseQuadratic ? `Sebuah algoritma melakukan dua perulangan bersarang masing-masing sebanyak ${n} kali. Berapa kali badan operasi dijalankan?` : `Satu perulangan memproses ${n} elemen tepat satu kali. Berapa operasi dasar dilakukan?`, chooseQuadratic ? quadratic : linear, chooseQuadratic ? `Dua perulangan bersarang memberi ${n} × ${n} = ${quadratic} operasi.` : `Setiap elemen diproses sekali, jadi terdapat ${linear} operasi dasar.`, Math.max(1, Math.floor((chooseQuadratic ? quadratic : linear) / 10)));
  }, ['algoritma', 'kompleksitas', 'perulangan']),
  staticFamily('uni-computing-database', 'Basis data dan SQL', [
    factItem('Kunci primer (primary key) pada tabel berfungsi untuk…', 'mengidentifikasi setiap baris secara unik', ['menyimpan kata sandi dalam teks terbuka', 'menghapus seluruh relasi', 'mengurutkan data berdasarkan warna layar'], 'Primary key memberi identitas unik bagi setiap baris.'),
    factItem('Perintah SQL SELECT umumnya digunakan untuk…', 'membaca atau mengambil data', ['menghapus server fisik', 'mengganti sistem operasi', 'mengirim surel tanpa data'], 'SELECT mengambil kolom dan baris yang diminta dari basis data.'),
    factItem('Foreign key membantu…', 'menghubungkan baris antar tabel melalui referensi', ['menyimpan gambar tanpa batas', 'mengubah semua kolom menjadi angka', 'menjamin data selalu rahasia tanpa kontrol akses'], 'Foreign key merujuk ke kunci pada tabel terkait.'),
    factItem('Normalisasi basis data bertujuan antara lain untuk…', 'mengurangi redundansi dan anomali data', ['memperbanyak duplikasi', 'menghapus seluruh hubungan', 'mengubah setiap nilai menjadi teks'], 'Normalisasi merancang tabel untuk mengurangi duplikasi dan masalah pembaruan.'),
  ], ['basis data', 'SQL', 'primary key', 'normalisasi']),
  staticFamily('uni-computing-web', 'Pemrograman web dan jaringan', [
    factItem('Metode HTTP GET umumnya digunakan untuk…', 'meminta atau membaca representasi sumber daya', ['menghapus semua akun', 'mengubah kata sandi tanpa otorisasi', 'menyimpan kata sandi secara otomatis'], 'GET meminta representasi sumber daya dan sebaiknya tidak mengubah keadaan server.'),
    factItem('Kode status HTTP 404 berarti…', 'sumber daya yang diminta tidak ditemukan', ['permintaan berhasil dibuat', 'server selalu sehat', 'kredensial pasti benar'], 'Status 404 menyatakan sumber daya tidak ditemukan.'),
    factItem('HTTPS melindungi komunikasi web dengan…', 'mengenkripsi koneksi menggunakan TLS', ['menghapus kebutuhan validasi input', 'menjamin semua situs bebas penipuan', 'menyimpan data hanya di perangkat pengguna'], 'HTTPS menggunakan TLS untuk mengenkripsi koneksi; keamanan aplikasi tetap perlu lapisan lain.'),
    factItem('DNS membantu menerjemahkan…', 'nama domain menjadi alamat IP yang diperlukan untuk koneksi', ['kode sumber menjadi gambar', 'kata sandi menjadi token pribadi', 'file lokal menjadi dokumen cetak'], 'DNS membantu menemukan alamat jaringan dari nama domain.'),
  ], ['web', 'HTTP', 'HTTPS', 'jaringan']),
];
const universityEducation = [
  staticFamily('uni-education-assessment', 'Strategi dan evaluasi pembelajaran', [
    factItem('Penilaian formatif terutama digunakan untuk…', 'memberi umpan balik selama proses belajar', ['menentukan diagnosis medis', 'menggantikan seluruh proses belajar', 'menghapus tujuan pembelajaran'], 'Penilaian formatif memberi informasi untuk memperbaiki pembelajaran yang sedang berlangsung.'),
    factItem('Tujuan belajar yang terukur sebaiknya menjelaskan…', 'perilaku atau hasil yang dapat diamati', ['kepribadian semua peserta', 'materi tanpa hasil yang diharapkan', 'jadwal libur saja'], 'Tujuan terukur menyebut hasil atau perilaku yang dapat diamati.'),
    factItem('Umpan balik yang efektif sebaiknya…', 'spesifik, tepat waktu, dan menunjukkan langkah perbaikan', ['hanya memberi label “buruk”', 'selalu dibandingkan dengan teman', 'diberikan tanpa melihat pekerjaan'], 'Umpan balik yang baik memberi informasi yang dapat digunakan untuk belajar.'),
    factItem('Instruksi yang inklusif mempertimbangkan…', 'akses dan kebutuhan belajar yang beragam', ['satu cara belajar yang wajib untuk semua', 'penghapusan semua pilihan akses', 'asumsi bahwa semua peserta memiliki alat yang sama'], 'Desain inklusif mempertimbangkan variasi akses dan kebutuhan peserta.'),
  ], ['pembelajaran', 'penilaian', 'evaluasi']),
  staticFamily('uni-education-psychology', 'Psikologi dan proses belajar', [
    factItem('Latihan mengambil kembali informasi dari ingatan tanpa melihat catatan dikenal sebagai…', 'retrieval practice', ['menyalin pasif', 'menghindari pengulangan', 'pembelajaran tanpa tujuan'], 'Retrieval practice memperkuat ingatan dengan memanggil informasi secara aktif.'),
    factItem('Contoh variabel pengganggu dalam penelitian kelas adalah…', 'faktor lain yang memengaruhi hasil selain metode yang diteliti', ['judul laporan', 'nomor halaman', 'warna kertas saja'], 'Variabel pengganggu dapat memberi penjelasan alternatif terhadap hasil.'),
    factItem('Korelasi antara dua hal saja tidak cukup untuk menyimpulkan…', 'hubungan sebab-akibat', ['bahwa data dapat diamati', 'bahwa keduanya mungkin terkait', 'bahwa penelitian perlu dirancang'], 'Korelasi tidak membuktikan kausalitas.'),
    factItem('Persetujuan peserta penelitian sebaiknya…', 'diberikan secara sadar setelah memperoleh informasi yang cukup', ['dianggap otomatis tanpa penjelasan', 'diambil setelah data disebarkan', 'tidak dapat ditarik kembali dalam kondisi apa pun'], 'Persetujuan etis memerlukan informasi dan pilihan yang sukarela.'),
  ], ['psikologi', 'belajar', 'penelitian', 'etika']),
  staticFamily('uni-education-research', 'Riset pendidikan', [
    factItem('Sampel acak dapat membantu…', 'mengurangi bias pemilihan dalam kondisi yang sesuai', ['menjamin tidak ada kesalahan ukur', 'menghapus kebutuhan definisi populasi', 'membuktikan hipotesis sebelum data terkumpul'], 'Pemilihan acak dapat membantu mengurangi bias seleksi, tetapi bukan jaminan sempurna.'),
    factItem('Instrumen penelitian yang reliabel menghasilkan…', 'pengukuran yang relatif konsisten pada kondisi sebanding', ['hasil yang selalu benar tanpa validitas', 'data tanpa kesalahan apa pun', 'kesimpulan yang tidak perlu diuji'], 'Reliabilitas berkaitan dengan konsistensi pengukuran.'),
    factItem('Validitas instrumen berkaitan dengan…', 'ketepatan instrumen mengukur konstruk yang dimaksud', ['jumlah warna grafik', 'kecepatan mengetik peneliti', 'panjang judul semata'], 'Validitas menilai apakah alat ukur benar-benar mengukur hal yang dituju.'),
    factItem('Dalam wawancara, pertanyaan netral sebaiknya…', 'tidak mengarahkan responden pada jawaban tertentu', ['mengandung jawaban yang diinginkan', 'meminta kata sandi pribadi', 'menggabungkan banyak hal yang tidak berkaitan'], 'Pertanyaan netral mengurangi pengaruh peneliti terhadap jawaban.'),
  ], ['riset', 'instrumen', 'validitas', 'reliabilitas']),
];
const universityLaw = [
  staticFamily('uni-law-basics', 'Konsep dasar hukum', [
    factItem('Dalam kajian hukum, asas praduga tak bersalah berarti…', 'seseorang dianggap tidak bersalah sampai kesalahannya dibuktikan melalui proses yang sah', ['setiap laporan pasti benar', 'bukti tidak perlu diperiksa', 'putusan dapat dibuat tanpa proses'], 'Asas ini menuntut pembuktian dan proses hukum yang semestinya.'),
    factItem('Hukum perdata umumnya mengatur…', 'hubungan dan sengketa hak/kewajiban antar subjek hukum', ['semua fenomena cuaca', 'prosedur eksperimen laboratorium', 'cara menghitung nilai rata-rata saja'], 'Hukum perdata banyak mengatur hubungan hukum antar pihak.'),
    factItem('Dalam penelitian hukum, sumber hukum perlu…', 'diidentifikasi dan diperiksa konteks serta keberlakuannya', ['dikutip tanpa nama', 'dianggap sama di semua waktu dan wilayah', 'diganti oleh opini tanpa sumber'], 'Analisis hukum bergantung pada sumber yang relevan dan konteks berlakunya.'),
    factItem('Tujuan kontrak yang disusun dengan jelas adalah…', 'menjelaskan hak, kewajiban, dan kesepakatan para pihak', ['menyembunyikan harga dari semua pihak', 'menghilangkan kebutuhan persetujuan', 'menjamin tidak pernah ada sengketa'], 'Dokumen yang jelas membantu para pihak memahami kesepakatan dan tanggung jawab.'),
  ], ['hukum', 'hak', 'kewajiban', 'kontrak']),
  staticFamily('uni-law-civil-criminal', 'Hukum perdata dan pidana', [
    factItem('Sengketa tentang pemenuhan perjanjian jual beli pada umumnya dibahas dalam ranah…', 'hukum perdata', ['meteorologi', 'hukum tata ruang saja', 'biologi molekuler'], 'Sengketa kontrak umumnya termasuk persoalan hukum perdata.'),
    factItem('Hukum pidana terutama berkaitan dengan…', 'perbuatan yang dilarang dan sanksi dalam aturan pidana', ['pencatatan stok rumah tangga', 'jadwal kelas', 'perubahan suhu air saja'], 'Hukum pidana mengatur tindak pidana dan konsekuensi hukumnya.'),
    factItem('Dalam penyelesaian sengketa, dokumentasi yang baik membantu…', 'menelusuri fakta dan kesepakatan yang relevan', ['menggantikan seluruh aturan hukum', 'memastikan setiap pihak selalu benar', 'menghapus kebutuhan komunikasi'], 'Dokumentasi memberi rekam fakta yang dapat diperiksa.'),
    factItem('Untuk pertanyaan hukum nyata, mahasiswa sebaiknya…', 'memeriksa peraturan yang berlaku dan berkonsultasi dengan profesional bila perlu', ['mengandalkan satu unggahan tanpa sumber', 'menganggap semua wilayah memiliki aturan sama', 'menghapus bukti yang relevan'], 'Aturan dan penerapannya bergantung pada konteks; kasus nyata memerlukan verifikasi.'),
  ], ['perdata', 'pidana', 'peraturan']),
  staticFamily('uni-law-research', 'Metode dan etika penelitian hukum', [
    factItem('Analisis peraturan yang baik sebaiknya memperhatikan…', 'teks, hierarki, konteks, dan hubungan dengan aturan lain', ['judul dokumen saja', 'jumlah huruf dalam pasal', 'warna sampul'], 'Penafsiran memerlukan konteks, kedudukan, dan keterkaitan aturan.'),
    factItem('Kutipan dalam tulisan hukum diperlukan untuk…', 'menunjukkan sumber dan memungkinkan pembaca memeriksa argumen', ['membuat tulisan lebih panjang tanpa tujuan', 'menggantikan analisis penulis', 'menyembunyikan asal gagasan'], 'Kutipan yang tepat mendukung keterlacakan sumber.'),
    factItem('Jika menemukan putusan yang tampak relevan, peneliti perlu memeriksa…', 'fakta perkara, pertimbangan, tanggal, dan statusnya', ['hanya jumlah halaman', 'komentar anonim saja', 'warna logo pengadilan'], 'Konteks dan status putusan penting untuk menilai relevansinya.'),
    factItem('Data pribadi dalam studi hukum sebaiknya…', 'dibatasi dan dilindungi sesuai tujuan serta ketentuan yang berlaku', ['dipublikasikan tanpa alasan', 'dikumpulkan sebanyak mungkin', 'dikirim ke pihak yang tidak terkait'], 'Prinsip minimisasi dan perlindungan data perlu diterapkan.'),
  ], ['metode', 'etika penelitian', 'putusan']),
];
const universityCommunication = [
  staticFamily('uni-communication-process', 'Proses komunikasi', [
    factItem('Dalam model komunikasi, gangguan yang menghambat pesan disebut…', 'noise / gangguan', ['umpan balik', 'tujuan audiens', 'saluran cadangan'], 'Noise adalah faktor yang menghambat atau mengubah penyampaian pesan.'),
    factItem('Umpan balik membantu pengirim untuk…', 'mengetahui bagaimana pesan diterima', ['menghapus seluruh konteks', 'menghindari audiens', 'mengubah pesan menjadi data rahasia'], 'Umpan balik menunjukkan respons penerima terhadap pesan.'),
    factItem('Sebelum memilih kanal komunikasi, tim sebaiknya memahami…', 'audiens, tujuan, dan konteks pesan', ['warna perangkat saja', 'jumlah huruf dalam nama tim', 'waktu tidur setiap penerima'], 'Kanal yang tepat bergantung pada tujuan dan karakteristik audiens.'),
    factItem('Pesan yang konsisten lintas kanal membantu…', 'mengurangi kebingungan audiens', ['memastikan semua orang setuju', 'menghapus kebutuhan bukti', 'menyamarkan identitas sumber'], 'Konsistensi membantu audiens memahami pesan yang sama.'),
  ], ['komunikasi', 'audiens', 'umpan balik', 'kanal']),
  staticFamily('uni-communication-media', 'Komunikasi massa dan media', [
    factItem('Literasi media mendorong pembaca untuk…', 'memeriksa sumber, konteks, dan tujuan pesan', ['meneruskan setiap unggahan', 'mengabaikan tanggal publikasi', 'menganggap jumlah suka sebagai bukti kebenaran'], 'Literasi media mencakup evaluasi sumber, konteks, dan maksud.'),
    factItem('Agenda setting dalam kajian media membahas bagaimana media dapat…', 'memengaruhi isu yang dianggap penting oleh publik', ['menentukan pendapat setiap orang secara pasti', 'menghapus semua sumber berita', 'membuat fakta tidak dapat diuji'], 'Agenda setting berkaitan dengan salience atau perhatian publik terhadap isu.'),
    factItem('Penyuntingan berita yang bertanggung jawab perlu…', 'memeriksa fakta dan memberi konteks yang relevan', ['mengubah kutipan tanpa tanda', 'menghapus koreksi', 'mengutamakan sensasi tanpa verifikasi'], 'Verifikasi dan konteks merupakan bagian penting dari praktik media yang bertanggung jawab.'),
    factItem('Jika gambar digital dipakai dalam berita, redaksi sebaiknya…', 'memeriksa asal, konteks, izin, dan kemungkinan manipulasi', ['menganggap gambar selalu asli', 'menghapus keterangan pembuat', 'mengubah isi tanpa penjelasan'], 'Gambar perlu diverifikasi dan digunakan dengan izin serta konteks yang tepat.'),
  ], ['media', 'berita', 'literasi media']),
  staticFamily('uni-communication-pr', 'Hubungan masyarakat dan komunikasi organisasi', [
    factItem('Saat organisasi menerima keluhan publik, respons awal yang baik adalah…', 'mendengarkan, memeriksa fakta, dan memberi tindak lanjut jelas', ['menghapus semua komentar', 'menyalahkan pelapor', 'memberi janji tanpa memeriksa'], 'Respons yang baik mengakui masukan dan menjelaskan proses penyelesaian.'),
    factItem('Pemetaan pemangku kepentingan membantu organisasi…', 'memahami pihak yang terdampak dan kebutuhan komunikasinya', ['menghapus perbedaan kepentingan', 'menentukan cuaca', 'menghindari akuntabilitas'], 'Stakeholder mapping membantu merancang komunikasi yang relevan.'),
    factItem('Komunikasi krisis sebaiknya mengutamakan…', 'informasi akurat, empati, dan pembaruan yang konsisten', ['spekulasi tercepat', 'menyalahkan pihak lain tanpa bukti', 'diam tanpa batas'], 'Informasi akurat dan empatik penting saat ketidakpastian tinggi.'),
    factItem('Evaluasi kampanye komunikasi sebaiknya mengukur…', 'hasil yang terkait dengan tujuan dan audiens', ['jumlah rapat saja', 'warna latar poster', 'jumlah file yang dibuat tanpa pemakaian'], 'Metrik harus terkait dengan tujuan komunikasi.'),
  ], ['public relations', 'pemangku kepentingan', 'krisis']),
];
const universityHealth = [
  staticFamily('uni-health-anatomy', 'Anatomi dan fisiologi dasar', [
    factItem('Pertukaran oksigen dan karbon dioksida terutama terjadi di…', 'alveolus paru-paru', ['lambung', 'kandung empedu', 'tulang kering'], 'Alveolus memiliki permukaan untuk pertukaran gas dengan kapiler.'),
    factItem('Sel darah merah membantu mengangkut oksigen terutama melalui…', 'hemoglobin', ['insulin', 'keratin', 'amilase'], 'Hemoglobin pada sel darah merah mengikat dan mengangkut oksigen.'),
    factItem('Ginjal berperan penting dalam…', 'menyaring darah dan mengatur keseimbangan cairan', ['memompa darah ke seluruh tubuh', 'menghasilkan cahaya untuk penglihatan', 'mengolah suara'], 'Ginjal membantu menyaring darah dan mengatur cairan serta elektrolit.'),
    factItem('Sistem saraf berperan dalam…', 'menerima dan mengoordinasikan informasi tubuh', ['mencerna makanan di lambung saja', 'membentuk tulang dari udara', 'mengalirkan air laut'], 'Sistem saraf menerima rangsangan dan mengoordinasikan respons.'),
  ], ['anatomi', 'fisiologi', 'tubuh']),
  staticFamily('uni-health-public', 'Kesehatan masyarakat dan pencegahan', [
    factItem('Surveilans kesehatan masyarakat bertujuan untuk…', 'mengumpulkan dan memantau data kesehatan secara sistematis', ['menghapus semua catatan pasien', 'menentukan diagnosis setiap individu tanpa pemeriksaan', 'menggantikan layanan kesehatan'], 'Surveilans memantau pola kesehatan untuk mendukung keputusan populasi.'),
    factItem('Upaya pencegahan primer berfokus pada…', 'mengurangi risiko sebelum penyakit atau masalah muncul', ['rehabilitasi setelah penyakit saja', 'pencatatan biaya tanpa intervensi', 'penghapusan data populasi'], 'Pencegahan primer bertujuan mencegah masalah sebelum terjadi.'),
    factItem('Saat membaca angka kesehatan, penting untuk memeriksa…', 'definisi, populasi, periode, dan cara pengukuran', ['warna grafik saja', 'jumlah halaman laporan', 'judul media sosial saja'], 'Konteks dan metode menentukan cara menafsirkan data.'),
    factItem('Program kesehatan komunitas sebaiknya dirancang dengan…', 'memahami kebutuhan, akses, dan masukan masyarakat', ['mengabaikan kelompok terdampak', 'menganggap semua warga memiliki kondisi sama', 'mengumpulkan data tanpa tujuan'], 'Pelibatan masyarakat membuat program lebih relevan dan dapat diakses.'),
  ], ['kesehatan masyarakat', 'pencegahan', 'data']),
  staticFamily('uni-health-nutrition', 'Gizi dan kesehatan', [
    factItem('Pola makan seimbang umumnya memperhatikan…', 'variasi pangan, kebutuhan individu, dan kecukupan zat gizi', ['satu jenis makanan saja', 'suplemen tanpa makanan', 'larangan seluruh kelompok pangan tanpa alasan'], 'Kecukupan gizi bergantung pada variasi dan kebutuhan setiap orang.'),
    factItem('Label pangan membantu konsumen mengetahui…', 'informasi komposisi dan nilai gizi yang dicantumkan', ['diagnosis kesehatan pasti', 'hasil laboratorium pribadi', 'semua risiko individu'], 'Label memberi informasi produk, bukan diagnosis pribadi.'),
    factItem('Riset gizi yang melibatkan manusia memerlukan…', 'persetujuan dan perlindungan peserta', ['pengumpulan data tanpa penjelasan', 'publikasi identitas peserta', 'penghapusan hak untuk menolak'], 'Etika penelitian mencakup informasi dan persetujuan sukarela.'),
    factItem('Jika membutuhkan saran diet untuk kondisi medis, langkah yang tepat adalah…', 'berkonsultasi dengan tenaga kesehatan yang kompeten', ['mengandalkan satu komentar anonim', 'mengikuti diet ekstrem dari iklan', 'menghentikan semua makanan tanpa arahan'], 'Kebutuhan medis perlu dibahas dengan profesional yang kompeten.'),
  ], ['gizi', 'nutrisi', 'kesehatan']),
];
const universityWriting = [
  staticFamily('uni-writing-argument', 'Penulisan akademik dan argumen', [
    factItem('Pernyataan tesis dalam esai berfungsi untuk…', 'menyampaikan klaim utama yang akan dibahas', ['mencantumkan seluruh daftar pustaka', 'menggantikan bukti', 'menyembunyikan topik'], 'Tesis menyatakan posisi atau klaim utama tulisan.'),
    factItem('Parafrasa yang benar harus…', 'menyampaikan gagasan sumber dengan kata sendiri dan tetap mencantumkan rujukan', ['mengganti beberapa kata tanpa memahami isi', 'menghapus atribusi sumber', 'mengubah kesimpulan sumber sesuka hati'], 'Parafrasa tetap menghormati gagasan sumber dan perlu atribusi.'),
    factItem('Sumber akademik yang relevan sebaiknya…', 'mendukung klaim dan dapat ditelusuri', ['dipilih hanya karena judul menarik', 'tidak memiliki penulis atau tanggal', 'selalu berupa komentar anonim'], 'Sumber harus relevan serta dapat diperiksa asal dan konteksnya.'),
    factItem('Kutipan langsung perlu diberi…', 'tanda kutip dan rujukan sesuai gaya yang digunakan', ['nama penulis yang dibuat-buat', 'tanggal yang tidak diketahui', 'huruf kapital seluruhnya'], 'Kutipan langsung harus dibedakan dari tulisan sendiri dan dirujuk.'),
  ], ['tesis', 'argumen', 'parafrasa', 'kutipan']),
  staticFamily('uni-writing-methods', 'Metodologi penelitian', [
    factItem('Hipotesis penelitian adalah…', 'dugaan yang dapat diuji berdasarkan pertanyaan dan teori', ['hasil yang sudah pasti benar sebelum pengumpulan data', 'daftar pustaka', 'judul tanpa variabel'], 'Hipotesis merupakan dugaan yang dapat diuji secara sistematis.'),
    factItem('Definisi operasional membantu…', 'menjelaskan bagaimana suatu konsep diukur atau diamati', ['menghindari pengukuran', 'menghapus batas penelitian', 'mengganti semua data dengan opini'], 'Definisi operasional menerjemahkan konsep ke indikator pengamatan.'),
    factItem('Variabel independen dalam rancangan tertentu adalah variabel yang…', 'diduga memengaruhi atau digunakan untuk menjelaskan perubahan variabel lain', ['selalu tidak dapat diamati', 'merupakan daftar pustaka', 'tidak pernah berubah'], 'Variabel independen diposisikan sebagai faktor penjelas/prediktor dalam rancangan.'),
    factItem('Bagian keterbatasan penelitian sebaiknya menjelaskan…', 'batas data, metode, dan cakupan kesimpulan', ['alasan menyembunyikan hasil', 'cara menghapus temuan yang berbeda', 'janji bahwa hasil berlaku untuk semua orang'], 'Keterbatasan membantu pembaca memahami cakupan hasil secara jujur.'),
  ], ['metode penelitian', 'variabel', 'hipotesis', 'data']),
  staticFamily('uni-writing-citation', 'Sitasi dan integritas akademik', [
    factItem('Mencantumkan sumber saat menggunakan gagasan orang lain bertujuan untuk…', 'memberi kredit dan memungkinkan pembaca melacak sumber', ['membuat klaim tidak dapat diuji', 'menghindari pemahaman materi', 'mengganti analisis penulis'], 'Sitasi mendukung atribusi dan keterlacakan.'),
    factItem('Data yang dihasilkan sendiri tetap perlu…', 'dijelaskan metode pengumpulan dan batasannya', ['dianggap selalu sempurna', 'dibagikan tanpa perlindungan', 'dihapus sebelum dianalisis'], 'Transparansi metode dan keterbatasan penting untuk menilai data.'),
    factItem('Mengubah hasil agar sesuai harapan peneliti merupakan…', 'pelanggaran integritas penelitian', ['parafrasa', 'sampling acak', 'triangulasi'], 'Memanipulasi hasil melanggar integritas akademik.'),
    factItem('Jika sumber yang dikutip tidak dapat diverifikasi, penulis sebaiknya…', 'mencari sumber tepercaya atau menghapus klaim tersebut', ['mengarang nama penulis', 'mengutipnya sebagai fakta pasti', 'menyembunyikan catatan'], 'Klaim harus didukung sumber yang dapat diperiksa.'),
  ], ['sitasi', 'integritas', 'sumber']),
];

const utbkEnglish = [
  staticFamily('utbk-english-literacy', 'English literacy and inference', [
    factItem('Read: “The pilot program reached 40 students at one school. Researchers plan to test it in other settings before drawing broader conclusions.” Which statement is best supported?', 'The current results are limited to a small initial setting.', ['The program works for every student.', 'The researchers have stopped collecting data.', 'All schools use the program.'], 'The passage explicitly describes a pilot at one school and more testing.'),
    factItem('Read: “Although the device reduced paper use, its battery replacement cost was higher than expected.” What is the main contrast?', 'A benefit occurred alongside an unexpected cost.', ['The device did not use a battery.', 'Paper use increased in every case.', 'The project had no measurable result.'], '“Although” signals contrast between the paper benefit and battery cost.'),
    factItem('Read: “Several residents reported fewer cars on the street after the bus schedule improved.” What evidence would strengthen the claim?', 'Comparable traffic counts before and after the schedule change.', ['A list of residents’ favorite colors.', 'The number of posters on the bus.', 'An unrelated weather report.'], 'Comparable traffic data is directly relevant to the claim.'),
    factItem('Read: “The author supports the proposal with interviews but notes that the sample excludes rural communities.” What limitation is acknowledged?', 'The evidence may not represent rural communities.', ['The interviews had no questions.', 'The proposal has already been rejected.', 'The author did not collect any information.'], 'The author explicitly identifies the missing rural sample.'),
  ], ['English literacy', 'reading', 'inference', 'evidence']),
  staticFamily('utbk-english-usage', 'Grammar and vocabulary in context', [
    factItem('Choose the best connector: “The sample was small; ___, the results should be interpreted carefully.”', 'therefore', ['meanwhile', 'for example', 'instead of'], '“Therefore” introduces a conclusion that follows from the small sample.'),
    factItem('Choose the best form: “Each participant ___ a consent form before the interview.”', 'signed', ['sign', 'signing', 'have sign'], 'The singular subject “each participant” takes the past-tense verb “signed” here.'),
    factItem('In the sentence “The findings are preliminary,” the word “preliminary” most nearly means…', 'early and not yet final', ['permanent and complete', 'unrelated to the study', 'impossible to review'], 'Preliminary findings are initial and may change after further study.'),
    factItem('Choose the clearest revision: “Due to the fact that the road was closed, the bus arrived late.”', 'Because the road was closed, the bus arrived late.', ['The bus due to the fact arrived road closed late.', 'The road was closed, despite the bus arrived late.', 'The bus arrived late because of closedness.'], 'The revision preserves the cause and result with fewer unnecessary words.'),
  ], ['grammar', 'vocabulary', 'connectors', 'sentence structure']),
];

const socialStudiesFamilies = [...geographyFamilies, ...historyFamilies, ...sociologyFamilies, ...economyFamilies];

function domainForSubject(level, subject) {
  const value = cleanText(subject).toLowerCase();
  if (level === 'UTBK') {
    if (value === 'penalaran umum') return 'utbk-reasoning';
    if (value === 'pemahaman bacaan dan menulis' || value === 'literasi bahasa indonesia') return 'utbk-reading-id';
    if (value === 'literasi bahasa inggris') return 'utbk-reading-en';
    if (value === 'pengetahuan kuantitatif' || value === 'penalaran matematika') return 'utbk-quant';
  }
  if (/matematika|kuantitatif|mathematics/u.test(value)) return 'math';
  if (/bahasa indonesia|penulisan akademik|literasi bahasa indonesia|pemahaman bacaan/u.test(value)) return 'indonesia';
  if (/bahasa inggris|literasi bahasa inggris|english/u.test(value)) return 'english';
  if (/bahasa arab/u.test(value)) return 'arabic';
  if (/bahasa jepang/u.test(value)) return 'japanese';
  if (/bahasa korea/u.test(value)) return 'korean';
  if (/ipa|biologi|biology|anatomi|fisiologi/u.test(value)) return 'biology';
  if (/fisika|physics/u.test(value)) return 'physics';
  if (/kimia|chemistry/u.test(value)) return 'chemistry';
  if (/geografi|geography/u.test(value)) return 'geography';
  if (/sejarah|history/u.test(value)) return 'history';
  if (/ekonomi|ekonometrika|mikroekonomi|makroekonomi/u.test(value)) return 'economics';
  if (/sosiologi|sociology|perilaku organisasi/u.test(value)) return 'sociology';
  if (/ips|ilmu pengetahuan sosial|social studies/u.test(value)) return 'social-studies';
  if (/pancasila|kewarganegaraan/u.test(value)) return 'pancasila';
  if (/agama|religion/u.test(value)) return 'religion';
  if (/pjok|olahraga|pendidikan jasmani/u.test(value)) return 'sports';
  if (/akuntansi|accounting/u.test(value)) return 'accounting';
  if (/teknik informatika|algoritma|basis data|pemrograman|jaringan komputer|komputer/u.test(value)) return 'computing';
  if (/manajemen|bisnis|pemasaran|sumber daya manusia|operasi|marketing/u.test(value)) return 'business';
  if (/pendidikan|strategi belajar|evaluasi pembelajaran|psikologi/u.test(value)) return 'education';
  if (/hukum/u.test(value)) return 'law';
  if (/komunikasi|public relations/u.test(value)) return 'communication';
  if (/kesehatan|gizi|nutrisi/u.test(value)) return 'health';
  if (/statistika|statistik|matematika ekonomi/u.test(value)) return 'math';
  return 'academic-writing';
}

function familiesFor(level, subject) {
  if (level === 'UTBK') {
    const domain = domainForSubject(level, subject);
    if (domain === 'utbk-reasoning') return utbkReasoning;
    if (domain === 'utbk-reading-id') return utbkReading;
    if (domain === 'utbk-reading-en') return utbkEnglish;
    return utbkQuant;
  }
  const domain = domainForSubject(level, subject);
  if (domain === 'math') return mathFamilies(level);
  if (domain === 'indonesia') return indonesiaFamilies;
  if (domain === 'english') return englishFamilies;
  if (domain === 'social-studies') return socialStudiesFamilies;
  if (domain === 'arabic') return arabicFamilies;
  if (domain === 'japanese') return japaneseFamilies;
  if (domain === 'korean') return koreanFamilies;
  if (domain === 'biology') {
    if (level === 'SD') return [...scienceBiology.slice(0, 2), ...physicsFamilies.slice(0, 1)];
    if (subject === 'IPA') return [...scienceBiology, ...physicsFamilies.slice(0, 2), ...chemistryFamilies.slice(0, 2)];
    return scienceBiology;
  }
  if (domain === 'physics') return physicsFamilies;
  if (domain === 'chemistry') return chemistryFamilies;
  if (domain === 'geography') return geographyFamilies;
  if (domain === 'history') return historyFamilies;
  if (domain === 'economics') return universityEconomics;
  if (domain === 'sociology') return sociologyFamilies;
  if (domain === 'pancasila') return pancasilaFamilies;
  if (domain === 'religion') return religionFamilies;
  if (domain === 'sports') return sportsFamilies;
  if (domain === 'accounting') return universityAccounting;
  if (domain === 'computing') return universityComputing;
  if (domain === 'business') return universityBusiness;
  if (domain === 'education') return universityEducation;
  if (domain === 'law') return universityLaw;
  if (domain === 'communication') return universityCommunication;
  if (domain === 'health') return universityHealth;
  return universityWriting;
}

function subjectsForLevel(level) {
  if (level === 'Mahasiswa') return [...new Set(majors.flatMap((major) => major.courses))];
  return Array.isArray(SUBJECTS[level]) ? SUBJECTS[level] : [];
}

export const QUESTION_BANK = Object.fromEntries(QUIZ_LEVEL_IDS.map((level) => [level, Object.fromEntries(subjectsForLevel(level).map((subject) => {
  const families = familiesFor(level, subject);
  return [subject, { subtopics: [...new Set(families.map((item) => item.topic))], familyIds: families.map((item) => item.id), dynamicVariants: true }];
}))]));

export function getQuizSubjects(level) { return subjectsForLevel(level); }
export function getQuizBankMetadata(level, subject) {
  if (!QUESTION_BANK[level]) return null;
  if (subject && subject !== 'all') return QUESTION_BANK[level][subject] || null;
  return QUESTION_BANK[level];
}

function normalizeHistory(history) {
  if (history instanceof Set) return history;
  if (!Array.isArray(history)) return new Set();
  return new Set(history.map((id) => cleanText(id)).filter(Boolean));
}
function normalizeQuestion(question) {
  return Boolean(question && typeof question.id === 'string' && question.id && typeof question.question === 'string' && question.question.trim()
    && Array.isArray(question.options) && question.options.length === 4 && question.options.every((option) => typeof option === 'string' && option.trim())
    && new Set(question.options).size === 4 && Number.isInteger(question.answer) && question.answer >= 0 && question.answer < question.options.length
    && question.explanation && question.options[question.answer].trim());
}

export function generateQuizSession({
  level = 'SMP', subject = 'all', topic = '', material = '', locale = 'id', difficulty = 'mixed', count = 5, history = [], rng = Math.random,
} = {}) {
  if (!QUIZ_LEVEL_IDS.includes(level)) throw Object.assign(new Error('Unknown quiz level.'), { code: 'invalid-level' });
  if (!['mixed', ...QUIZ_DIFFICULTIES].includes(difficulty)) throw Object.assign(new Error('Unknown quiz difficulty.'), { code: 'invalid-difficulty' });
  const questionCount = Math.min(20, Math.max(1, Math.floor(Number(count) || 5)));
  const subjects = subjectsForLevel(level);
  if (!subjects.length) throw Object.assign(new Error('No subjects available.'), { code: 'empty-bank' });
  const selectedSubjects = subject === 'all' ? subjects : subjects.includes(subject) ? [subject] : [];
  if (!selectedSubjects.length) throw Object.assign(new Error('Unknown quiz subject.'), { code: 'unknown-subject' });
  if (String(material ?? '').trim()) {
    const questions = generateMaterialQuestions({ material, topic, level, subject, difficulty, count: questionCount, locale, rng });
    const materialTopic = cleanText(topic) || (locale === 'en' ? 'My study notes' : locale === 'ja' ? '学習メモ' : locale === 'ar' ? 'ملاحظاتي الدراسية' : locale === 'ko' ? '학습 노트' : locale === 'ms' ? 'Nota pembelajaran' : 'Materi belajar');
    return {
      id: `session-${Date.now().toString(36)}-${hashText(questions.map((item) => item.id).join('|'))}`,
      level,
      subject,
      topic: materialTopic,
      difficulty,
      count: questions.length,
      requestedCount: questionCount,
      source: 'material',
      questions,
    };
  }
  const normalizedTopic = cleanText(topic).toLocaleLowerCase();
  let families = selectedSubjects.flatMap((item) => familiesFor(level, item).map((entry) => ({ ...entry, subject: item })));
  if (normalizedTopic) {
    const matched = families.filter((entry) => [entry.topic, ...entry.keywords].some((label) => cleanText(label).toLocaleLowerCase().includes(normalizedTopic) || normalizedTopic.includes(cleanText(label).toLocaleLowerCase())));
    if (!matched.length) throw Object.assign(new Error('No matching topic in this question bank.'), { code: 'unknown-topic' });
    families = matched;
  }
  const priorIds = normalizeHistory(history);
  const sessionIds = new Set();
  const questions = [];
  const bankOrder = shuffle(families, rng);
  const attemptsPerQuestion = Math.max(240, questionCount * 80);
  for (let index = 0; index < questionCount; index += 1) {
    let accepted = null;
    for (let attempt = 0; attempt < attemptsPerQuestion; attempt += 1) {
      const template = bankOrder[(index + attempt) % bankOrder.length];
      const actualDifficulty = difficulty === 'mixed' ? pick(QUIZ_DIFFICULTIES, rng) : difficulty;
      const context = { level, subject: template.subject, difficulty: actualDifficulty, rng };
      try {
        const raw = template.build(context, template);
        if (!raw) continue;
        const candidate = raw.id ? raw : makeQuestion(context, template, raw.prompt, raw.correct, raw.distractors, raw.explanation);
        if (!normalizeQuestion(candidate) || priorIds.has(candidate.id) || sessionIds.has(candidate.id)) continue;
        accepted = candidate;
        break;
      } catch (error) {
        console.error('[Quiz] Question template failed:', template.id, error);
      }
    }
    if (!accepted) throw Object.assign(new Error('Could not generate enough unseen questions. Try a different topic or count.'), { code: 'history-exhausted' });
    sessionIds.add(accepted.id);
    questions.push(accepted);
  }
  return { id: `session-${Date.now().toString(36)}-${hashText(questions.map((item) => item.id).join('|'))}`, level, subject, topic: cleanText(topic), difficulty, count: questions.length, questions };
}
