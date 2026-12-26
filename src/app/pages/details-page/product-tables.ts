import { DomSanitizer } from '@angular/platform-browser';
import { cleanRichHtml } from '../../services/pipes/safe-html/rich-html';
import { TProductAttributes } from '../../services/products-service/products.service';

function cellText(node: Node): string {
  if (node.nodeType === 3) return node.textContent || '';
  if (node.nodeName === 'BR') return ' ';
  return Array.from(node.childNodes).map(cellText).join('');
}

function rowKey(name: string, value: unknown): string {
  const normalize = (text: unknown) => String(text ?? '').trim().replace(/\s+/g, ' ')
    .replace(/(^|[^а-яa-z])(км|мм|см|м|cm|mm|m) ?([23²³])(?=$|[\s/.,)])/gi,
      (_, prefix, unit, power) => prefix + unit + power.normalize('NFKC'));
  return JSON.stringify([normalize(name).replace(/:$/, '').toLowerCase(), normalize(value)]);
}

export function productTables(doc: Document, sanitizer: DomSanitizer, html: string,
                              attributes: TProductAttributes[] = []) {
  const rows = new Set<string>();
  const markup = cleanRichHtml(doc, sanitizer, html || '', false, (table, safe) => {
    let columns = 0;
    for (const tr of Array.from(table.querySelectorAll('tr'))) {
      const cells = Array.from(tr.children);
      columns = Math.max(columns, cells.length);
      if (cells.length === 2 && !tr.querySelector('table, script, style, [rowspan]') && cells[1].textContent?.trim()) {
        rows.add(rowKey(cellText(cells[0]), cellText(cells[1])));
      }
    }
    const manual = table.getAttribute('data-table-mode') === 'manual';
    const type = manual ? 'manual' : columns > 3 ? 'wide' : columns === 2 ? 'pair' : 'regular';
    return '<div class="spec-scroll ' + type + '" tabindex="0">' + safe + '</div>';
  });
  return {
    html: sanitizer.bypassSecurityTrustHtml(markup),
    hasTable: markup.includes('<table'),
    attributes: attributes.filter(item => item.unit || !rows.has(rowKey(item.name, item.value))),
  };
}
