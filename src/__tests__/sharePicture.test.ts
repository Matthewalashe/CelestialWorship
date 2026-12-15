import { describe, it, expect } from 'vitest';
import { fitBlocks, pictureFileName, wrapLines } from '../utils/shareCard';

// A stand-in for the canvas: every character is half the type size wide
const measureAt = (s: string, size: number) => s.length * size * 0.5;

describe('words on a shared picture', () => {
  it('keeps a hymn’s own line breaks, and wraps a long Bible passage', () => {
    expect(wrapLines('Arakunrin o,\nArabinrin o,', 1000, s => s.length * 10)).toEqual(['Arakunrin o,', 'Arabinrin o,']);
    expect(wrapLines('one two three four', 90, s => s.length * 10)).toEqual(['one two', 'three', 'four']);
  });

  it('uses large type for a short verse', () => {
    expect(fitBlocks([{ lines: ['Jesus wept.'] }], 888, 1000, measureAt).size).toBe(68);
  });

  it('makes long passages smaller until they fit, and never spills off the picture', () => {
    const long = 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. '.repeat(4);
    const fit = fitBlocks([{ lines: [long] }], 888, 900, measureAt);
    expect(fit.size).toBeLessThan(68);
    expect(fit.height).toBeLessThanOrEqual(900);
  });

  it('cuts what can never fit short, with an ellipsis, rather than overflow', () => {
    const fit = fitBlocks([{ lines: ['word '.repeat(2000)] }], 888, 400, measureAt);
    expect(fit.height).toBeLessThanOrEqual(400);
    expect(fit.cut).toBe(true);
    const last = fit.blocks[fit.blocks.length - 1].lines;
    expect(last[last.length - 1].endsWith('…')).toBe(true);
  });

  it('fits Yorùbá and English stanzas together, the English kept soft', () => {
    const fit = fitBlocks([{ lines: ['Arakunrin o,', 'Arabinrin o,'] }, { lines: ['Oh my brothers,', 'Oh my sisters,'], soft: true }], 888, 1000, measureAt);
    expect(fit.blocks.map(b => b.soft)).toEqual([false, true]);
    expect(fit.blocks[0].lines).toEqual(['Arakunrin o,', 'Arabinrin o,']);
  });

  it('names the file plainly, whatever the reference', () => {
    expect(pictureFileName('John 3:16-18')).toBe('John-3-16-18.jpg');
    expect(pictureFileName('Lúùkù 2:11')).toBe('Lúùkù-2-11.jpg');
    expect(pictureFileName('///')).toBe('celestialworship.jpg');
  });
});
