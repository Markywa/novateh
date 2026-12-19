import { DOCUMENT } from '@angular/common';
import { inject, Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'productSummary', standalone: true })
export class ProductSummaryPipe implements PipeTransform {
  private readonly doc = inject(DOCUMENT);

  transform(description: string | null | undefined, limit?: number): string {
    let text = description ?? '';
    if (/[<&]/.test(text)) {
      // Parse in an inert template. Return text for interpolation, never HTML.
      const template = this.doc.createElement('template');
      template.innerHTML = text;
      const root = template.content || template;
      root.querySelectorAll('script, style, noscript').forEach(node => node.remove());
      root.querySelectorAll('p, br, li, div, h1, h2, h3, h4, td, th').forEach(node => {
        node.appendChild(this.doc.createTextNode(' '));
      });
      text = root.textContent ?? '';
    }
    text = text.replace(/\s+/g, ' ').trim();
    return limit && text.length > limit ? text.slice(0, limit).trimEnd() + '...' : text;
  }
}
