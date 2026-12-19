import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CatalogViewsService } from './catalog-views.service';

describe('CatalogViewsService', () => {
  function setup(platform = 'browser') {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: PLATFORM_ID, useValue: platform }],
    });
    return {
      service: TestBed.inject(CatalogViewsService),
      http: TestBed.inject(HttpTestingController),
      doc: TestBed.inject(DOCUMENT),
    };
  }

  it('only counts a continuous visible visit once', fakeAsync(() => {
    const { service, http, doc } = setup();
    const hidden = spyOnProperty(doc, 'hidden', 'get').and.returnValue(false);
    service.track('groups', 42);
    tick(1000);
    hidden.and.returnValue(true);
    doc.dispatchEvent(new Event('visibilitychange'));
    tick(3000);
    http.expectNone('/v1/groups/42/view');
    hidden.and.returnValue(false);
    doc.dispatchEvent(new Event('visibilitychange'));
    tick(1500);
    const request = http.expectOne({ method: 'POST', url: '/v1/groups/42/view' });
    expect(request.request.body).toBeNull();
    request.flush(null);
    doc.dispatchEvent(new Event('visibilitychange'));
    tick(2000);
    http.verify();
  }));

  it('cancels the timer on navigation', fakeAsync(() => {
    const { service, http } = setup();
    const visit = service.track('products', 7);
    expect(visit?.closed).toBeFalse();
    visit?.unsubscribe();
    tick(2000);
    http.verify();
  }));

  it('does not send an event during SSR', fakeAsync(() => {
    const { service, http } = setup('server');
    expect(service.track('products', 7)).toBeUndefined();
    tick(2000);
    http.verify();
  }));
});
