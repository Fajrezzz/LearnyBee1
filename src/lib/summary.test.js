import { describe, expect, it } from 'vitest';
import {
  MAX_STUDY_FILE_BYTES,
  MAX_STUDY_TEXT_LENGTH,
  readStudyFile,
  splitStudySentences,
  summarizeStudyText,
} from './summary.js';

describe('local study summaries', () => {
  it('splits sentences with punctuation and returns extractive notes from the source', () => {
    const text = 'Photosynthesis converts light energy into chemical energy. Plants use chlorophyll to capture sunlight. Carbon dioxide and water become glucose and oxygen. Glucose stores chemical energy that helps plants grow. The process also releases oxygen into the air.';
    const sentences = splitStudySentences(text, 'en');
    const result = summarizeStudyText(text, 'en');

    expect(sentences).toHaveLength(5);
    expect(result.points).toHaveLength(3);
    expect(result.summary).toContain('Photosynthesis converts light energy');
    expect(result.points.every((point) => sentences.includes(point))).toBe(true);
    const selectedIndexes = result.points.map((point) => sentences.indexOf(point));
    expect(selectedIndexes).toEqual([...selectedIndexes].sort((left, right) => left - right));
  });

  it('supports Japanese sentence segmentation and safely handles blank input', () => {
    expect(splitStudySentences('水は凍ると氷になります。氷は温まると水に戻ります。', 'ja')).toHaveLength(2);
    expect(summarizeStudyText('   ', 'id')).toEqual({ summary: '', points: [] });
  });

  it('reads a TXT source locally and rejects unsupported, empty, or oversized files', async () => {
    const text = 'A local text file contains notes about a topic. The notes stay in the browser while they are summarized.';
    const txtFile = { name: 'lesson.txt', type: 'text/plain', size: text.length, text: async () => text };
    expect(await readStudyFile(txtFile)).toBe(text);

    await expect(readStudyFile({ name: 'photo.png', type: 'image/png', size: 4 })).rejects.toMatchObject({ code: 'unsupportedFile' });
    await expect(readStudyFile({ name: 'empty.txt', type: 'text/plain', size: 0, text: async () => '   ' })).rejects.toMatchObject({ code: 'emptyFile' });
    await expect(readStudyFile({ name: 'large.txt', type: 'text/plain', size: MAX_STUDY_FILE_BYTES + 1 })).rejects.toMatchObject({ code: 'fileTooLarge' });
    await expect(readStudyFile({ name: 'long.txt', type: 'text/plain', size: 1, text: async () => 'x'.repeat(MAX_STUDY_TEXT_LENGTH + 1) })).rejects.toMatchObject({ code: 'textTooLong' });
  });
});
