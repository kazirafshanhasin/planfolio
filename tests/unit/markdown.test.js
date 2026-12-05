// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import katex from 'katex';
import { parseBlocks, parseInline, render, useKatex } from '../../src/lib/markdown.js';
import { texToPlain } from '../../src/lib/texplain.js';
import { cleanMarkdown } from '../../src/services/sanitize.js';

describe('markdown', () => {
  it('parses blocks', () => {
    const b = parseBlocks('# T\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n- x\n- y\n\n---\n> q');
    expect(b.map((x) => x.type)).toEqual(['h', 'table', 'ul', 'hr', 'quote']);
    expect(b[1].rows).toEqual([['a', 'b'], ['1', '2']]);
  });
  it('keeps underscores inside maths and leaves currency alone', () => {
    expect(parseInline('$x_1 + y_2$ and _note_')).toEqual([{ t: 'math', v: 'x_1 + y_2', display: false }, { t: 'text', v: ' and ' }, { t: 'em', v: 'note', children: [{ t: 'text', v: 'note' }] }]);
    expect(parseInline('It costs $5 and $10.').every((t) => t.t === 'text')).toBe(true);
  });
  it('renders untrusted text as text, never as HTML', () => {
    useKatex(katex);
    const node = document.createElement('div');
    render('# <img src=x onerror=alert(1)>\n\n<script>alert(1)</script> **b** $\\frac12$', node);
    expect(node.querySelector('img')).toBeNull();
    expect(node.querySelector('script')).toBeNull();
    expect(node.querySelector('h1').textContent).toContain('<img');
    expect(node.querySelector('.katex')).not.toBeNull();
  });
  it('strips HTML tags from AI output but keeps maths comparisons', () => {
    expect(cleanMarkdown('a <script>x()</script>b <b>bold</b> $a<b$ and $c>d$')).toBe('a b bold $a<b$ and $c>d$');
  });
});

describe('LaTeX to text for Word', () => {
  it('writes readable Unicode', () => {
    expect(texToPlain('\\frac{3}{4}')).toBe('3/4');
    expect(texToPlain('1\\tfrac{1}{2}')).toBe('1 1/2');
    expect(texToPlain('x^{2}-3x+2')).toBe('x²-3x+2');
    expect(texToPlain('\\sqrt{2}\\times\\pi')).toBe('√2×π');
    expect(texToPlain('\\frac{d^2y}{dx^2}')).toBe('d²y/dx²');
    expect(texToPlain('\\frac{x+1}{2}')).toBe('(x+1)/2');
  });
});
