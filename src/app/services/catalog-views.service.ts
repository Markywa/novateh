import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { EMPTY, fromEvent, startWith, switchMap, take, timer } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CatalogViewsService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly document = inject(DOCUMENT);
  private readonly http = inject(HttpClient);

  track(kind: 'products' | 'groups', id: number) {
    if (!this.browser || !id) return;

    // Ignore SSR, background tabs and pages abandoned during a quick navigation.
    return fromEvent(this.document, 'visibilitychange').pipe(
      startWith(null),
      switchMap(() => this.document.hidden ? EMPTY : timer(1500)),
      take(1),
      switchMap(() => this.http.post<void>(`${environment.baseUrl}/v1/${kind}/${id}/view`, null)),
    ).subscribe({ error: () => { /* Statistics must not interrupt browsing. */ } });
  }
}
