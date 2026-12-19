import { TestBed } from '@angular/core/testing';
import { ProductSummaryPipe } from './product-summary.pipe';

describe('ProductSummaryPipe', () => {
  const summary = () => TestBed.runInInjectionContext(() => new ProductSummaryPipe());

  it('preserves words, entities and paragraph boundaries without displaying tags', () => {
    const text = '<p>First <strong>A &amp; B</strong></p><p>Second<br>line</p>';
    expect(summary().transform(text)).toBe('First A & B Second line');
  });

  it('truncates the visible text rather than the markup', () => {
    expect(summary().transform('<p><strong>Steel</strong> pipe</p>', 5)).toBe('Steel...');
    expect(summary().transform('<p>Steel</p>', 5)).toBe('Steel');
  });

  it('keeps plain comparisons and ignores scripts and styles', () => {
    expect(summary().transform('2 < 3 & 4 > 1<script>bad()</script><style>b{}</style>')).toBe('2 < 3 & 4 > 1');
    expect(summary().transform(null)).toBe('');
  });
});
