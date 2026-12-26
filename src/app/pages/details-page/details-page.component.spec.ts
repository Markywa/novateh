import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, PLATFORM_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CatalogViewsService } from '../../services/catalog-views.service';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { EMPTY, of, Subject } from 'rxjs';
import { AgentsService } from '../../services/agents/agents.service';
import { AnalyticsService } from '../../services/analytics/analytics.service';
import { BreadCrumbsService } from '../../services/bread-crumbs/bread-crumbs.service';
import { CartService } from '../../services/cart-service/cart.service';
import { SafeHtmlPipe } from '../../services/pipes/safe-html/safe-html.pipe';
import { ProductsService, TProductCardDetails } from '../../services/products-service/products.service';
import { SeoService } from '../../services/seo/seo.service';
import { DetailsPageComponent } from './details-page.component';
import { CarouselComponent } from '../../components/carousel/carousel.component';

for (const platform of ['browser', 'server']) {
describe(`Product content rendering (${platform})`, () => {
  let fixture: ComponentFixture<DetailsPageComponent>;
  let params: Subject<ParamMap>;
  let getProduct: jasmine.Spy;

  beforeEach(async () => {
    params = new Subject<ParamMap>();
    getProduct = jasmine.createSpy('getProduct');
    await TestBed.configureTestingModule({
      imports: [DetailsPageComponent],
      providers: [
        { provide: CatalogViewsService, useValue: { track: () => undefined } },
        { provide: PLATFORM_ID, useValue: platform },
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        { provide: ProductsService, useValue: { getProductDetails$: getProduct } },
        { provide: MatDialog, useValue: {} },
        { provide: CartService, useValue: { itemIsAdded$: () => of(false) } },
        { provide: SeoService, useValue: { product: () => {} } },
        { provide: BreadCrumbsService, useValue: { pushBreadcrumb: () => {} } },
        { provide: AgentsService, useValue: { getAgentsList$: () => EMPTY } },
        { provide: AnalyticsService, useValue: {} },
      ],
    }).overrideComponent(DetailsPageComponent, {
      // Exercise the actual product template without unrelated child services.
      set: { imports: [CommonModule, SafeHtmlPipe, CarouselComponent], schemas: [NO_ERRORS_SCHEMA] },
    }).compileComponents();

    fixture = TestBed.createComponent(DetailsPageComponent);
    fixture.componentInstance.productEntity = {
      id: 1, name: 'Product', description: '', seo: {}, price: '0',
      attributes: [], certificates_list: [],
    } as unknown as TProductCardDetails;
  });

  function render(description: string): HTMLElement {
    fixture.componentInstance.productEntity = {
      ...fixture.componentInstance.productEntity, description,
    };
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.container-content__desc');
  }

  it('renders editor paragraphs, emphasis, lists and line breaks as markup', () => {
    const element = render('<p>First <strong>bold</strong></p><p>Second<br>line</p><ul><li>Item</li></ul>');
    expect(element.querySelectorAll('p').length).toBe(2);
    expect(element.querySelector('strong')!.textContent).toBe('bold');
    expect(element.querySelector('li')!.textContent).toBe('Item');
    expect(element.querySelector('br')).not.toBeNull();
    expect(element.textContent).not.toContain('<p>');
  });

  it('preserves plain text and decodes entities only once', () => {
    expect(render('Density 60 kg/m3, 2 < 3 & 5 > 4').textContent).toBe('Density 60 kg/m3, 2 < 3 & 5 > 4');
    const element = render('<p>A &amp; B &lt;script&gt;literal&lt;/script&gt;</p>');
    expect(element.textContent).toBe('A & B <script>literal</script>');
    expect(element.querySelector('script')).toBeNull();
  });

  it('strips executable markup instead of bypassing Angular sanitization', () => {
    const element = render('<p onclick="alert(1)">Safe</p><script>alert(1)</script><img onerror="alert(1)"><iframe srcdoc="<script>alert(1)</script>"></iframe><a href="javascript:alert(1)">Link</a>');
    expect(element.querySelector('script, iframe, [onclick], [onerror], [srcdoc]')).toBeNull();
    expect(element.querySelector('a')!.getAttribute('href')).not.toBe('javascript:alert(1)');
    expect(element.querySelector('p')!.textContent).toBe('Safe');
  });

  it('updates the description when switching products and handles an empty value', () => {
    render('<p>Previous product</p>');
    expect(render('<p>Next product</p>').textContent).toBe('Next product');
    expect(render('').textContent).toBe('');
  });

  it('keeps the photo panel at carousel height when the description grows', () => {
    render('<p>Short description</p>');
    const photo: HTMLElement = fixture.nativeElement.querySelector('.container-content__img');
    const carousel: HTMLElement = photo.querySelector('.carousel')!;
    const initialHeight = photo.getBoundingClientRect().height;
    expect(initialHeight).toBeGreaterThan(0);
    expect(getComputedStyle(photo).alignSelf).toBe('start');
    render('<p>Long product description</p>'.repeat(40));
    expect(photo.getBoundingClientRect().height).toBeCloseTo(initialHeight, 0);
    expect(photo.getBoundingClientRect().height).toBeCloseTo(carousel.getBoundingClientRect().height, 0);
  });

  it('keeps the primary photo viewer separate from the additional gallery', () => {
    const component = fixture.componentInstance;
    if (platform !== 'browser') {
      component.openCarouselPreview(0);
      expect(component.previewVisible).toBeFalse();
      return;
    }
    component.carouselItems = [{ id: 1, image: '/one.png' }, { id: 2, image: '/two.png' }];
    component.galleryItems = [{ id: 10, url: '/extra.png', title: 'Extra', type: 'image', mime_type: 'image/png', size_bytes: 0, sort_order: 0 }];
    render('Description');
    component.openCarouselPreview(0);
    expect(component.previewItems.length).toBe(2);
    component.nextItem();
    expect(component.previewMedia!.url).toBe('/two.png');
    component.zoomIn(); expect(component.scale).toBe(1.5);
    component.prevItem(); expect(component.previewMedia!.url).toBe('/one.png');
    expect(component.scale).toBe(1);
    component.closePreview();
    component.openMediaPreview(component.galleryItems[0], 0);
    expect(component.previewItems.length).toBe(1);
    expect(component.previewMedia!.url).toBe('/extra.png');
    component.closePreview();
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  function renderTable(html: string, assortment = false): HTMLElement {
    fixture.detectChanges();
    getProduct.and.returnValue(of({
      ...fixture.componentInstance.productEntity,
      characteristics_html: assortment ? '' : html,
      assortment_html: assortment ? html : '',
    }));
    params.next(convertToParamMap({ id: 'test-product' }));
    if (assortment) fixture.componentInstance.switchView('view2');
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.catalog-rich-text');
  }

  for (const assortment of [false, true]) {
    it('confines wide tables without wrapping the surrounding text', () => {
      const element = renderTable('<p>Before</p><table><tr><td>A</td><td>B</td><td>C</td><td>D</td></tr></table><p>After</p>', assortment);
      expect(element.querySelector('.spec-scroll.wide table')?.textContent).toBe('ABCD');
      expect(element.querySelector('.spec-scroll p')).toBeNull();
    });

    it(`keeps editor column widths and merged cells in ${assortment ? 'assortment' : 'characteristics'}`, () => {
      const element = renderTable('<table data-table-mode="manual"><caption>Sizes</caption><colgroup><col style="width: 41%;"><col span="2" style="width: 29.5%;"></colgroup><tbody><tr style="height: 24px;"><td rowspan="2" style="background-color: #fffcda;">Size</td><td colspan="2">100</td></tr><tr><td>200</td><td>300</td></tr></tbody><tfoot><tr><td colspan="3">Total</td></tr></tfoot></table>', assortment);
      expect(element.querySelectorAll('colgroup > col').length).toBe(2);
      expect((element.querySelector('col') as HTMLElement).style.width).toBe('41%');
      expect(element.querySelectorAll('col')[1].getAttribute('span')).toBe('2');
      expect(element.querySelector('td[colspan="2"]')!.textContent).toBe('100');
      expect(element.querySelector('td[rowspan="2"]')).not.toBeNull();
      expect((element.querySelector('tr') as HTMLElement).style.height).toBe('24px');
      expect(element.querySelector('caption')!.textContent).toBe('Sizes');
      expect(element.querySelector('tfoot')).not.toBeNull();
    });

    it('applies editor styles only on the opted-in table and keeps sanitizing', () => {
      const body = '<tr><td width="800" style="color:red;position:fixed" onclick="bad()">A</td>' +
        '<td colspan="2"><strong>B</strong></td></tr></table>';
      const element = renderTable('<table data-table-mode="manual">' + body +
        '<table style="width:900px" class="legacy">' + body, assortment);
      expect(element.querySelectorAll('.spec-scroll').length).toBe(2);
      expect((element.querySelector('.manual td') as HTMLElement).style.cssText).toBe('color: red;');
      expect(element.querySelector('[onclick], .legacy, .pair [style], .pair [width]')).toBeNull();
      expect(element.querySelector('.pair td[colspan="2"] strong')?.textContent).toBe('B');
    });
  }

  it('preserves spaces around formatting and blank paragraphs that set row height', () => {
    const element = renderTable('<table><tbody><tr><td><p>First <strong>bold</strong> last</p><p>&nbsp;</p></td></tr></tbody></table>');
    expect(element.querySelector('p')!.textContent).toBe('First bold last');
    expect(element.querySelectorAll('p')[1].textContent).toBe('\u00a0');
  });

  it('only hides exact attribute pairs already shown in the HTML', () => {
    fixture.componentInstance.productEntity.attributes = [
      { id: 1, name: 'Weight', value: 10, unit: '' },
      { id: 2, name: 'Weight', value: 20, unit: '' },
      { id: 3, name: 'Weight', value: 10, unit: 'kg' },
    ];
    renderTable('<table><tr><td>Weight:</td><td>10</td></tr></table>');
    expect(fixture.componentInstance.extraAttributes.map(a => a.id)).toEqual([2, 3]);
    expect(fixture.componentInstance.productEntity.attributes.length).toBe(3);
  });

  it('recognizes units in superscript without collapsing distinct quantities', () => {
    fixture.componentInstance.productEntity.attributes = [
      { id: 1, name: 'Density A', value: '1.3 г/см 3', unit: null },
      { id: 2, name: 'Density A', value: '1.3 г/см 2', unit: null },
    ];
    renderTable('<table><tr><td>Density<br>A</td><td>1.3 г/см<sup>3</sup></td></tr></table>');
    expect(fixture.componentInstance.extraAttributes.map(a => a.id)).toEqual([2]);
  });

  it('keeps small editor images proportionate and aligned without stretching', () => {
    const element = renderTable('<p style="text-align:right"><img src="/test.png" width="120" height="60" style="width:120px;height:60px;margin-left:auto;display:block" onerror="alert(1)"></p>');
    const img = element.querySelector('img')!;
    expect(img.style.width).toBe('120px');
    expect(img.style.maxWidth).toBe('100%');
    expect(img.style.height).toBe('auto');
    expect(img.style.marginLeft).toBe('auto');
    expect(element.querySelector('p')!.style.textAlign).toBe('right');
    expect(img.hasAttribute('onerror')).toBeFalse();
  });

  it('rejects executable CSS and overlay positioning in editor content', () => {
    const element = renderTable('<p style="position:fixed;background:url(https://evil.invalid/track);width:expression(alert(1));color:red">Safe</p>');
    expect(element.querySelector('p')!.style.cssText).toBe('color: red;');
  });

  it('removes scripts, event handlers, duplicate microdata and executable URLs from tables', () => {
    const element = renderTable('<table itemscope itemtype="https://schema.org/Product"><tbody><tr><td onclick="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Link</a></td></tr></tbody></table>');
    expect(element.querySelector('script, [onclick], [itemscope], [itemtype]')).toBeNull();
    expect(element.textContent).not.toContain('alert(1)');
    expect(element.querySelector('a')!.getAttribute('href')).not.toBe('javascript:alert(1)');
  });
});
}
