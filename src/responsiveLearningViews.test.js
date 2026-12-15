import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(`${process.cwd()}/src/styles.css`, 'utf8');

describe('mobile-specific learning layouts', () => {
  it('stacks the quiz and Tutor Bee columns at tablet/mobile widths', () => {
    expect(css).toMatch(/@media\s*\(max-width:\s*780px\)[\s\S]*?\.summary-layout, \.quiz-start-grid[\s\S]*?\.tutor-layout[\s\S]*?grid-template-columns:\s*1fr/u);
  });

  it('keeps long Tutor messages inside bubbles and adapts the composer for narrow screens', () => {
    expect(css).toMatch(/\.chat-bubble\s*\{[^}]*overflow-wrap:\s*anywhere;[^}]*word-break:\s*break-word;/u);
    expect(css).toMatch(/@media\s*\(max-width:\s*540px\)[\s\S]*?\.chat-input-meta\s*\{[^}]*flex-wrap:\s*wrap;/u);
    expect(css).toMatch(/\.chat-input-row\.tutor-input-row textarea\s*\{[^}]*min-width:\s*0;[^}]*max-height:\s*180px;/u);
  });
});
