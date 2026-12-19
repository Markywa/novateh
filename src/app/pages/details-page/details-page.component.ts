import { CatalogViewsService } from '../../services/catalog-views.service';
import { Component, inject, OnInit, HostListener, PLATFORM_ID, DestroyRef } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ProductsService, TProductCardDetails } from '../../services/products-service/products.service';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { MatDialog } from '@angular/material/dialog';
import { RequestModalComponent } from '../../shared/request-modal/request-modal.component';
import { CartService } from '../../services/cart-service/cart.service';
import { AsyncPipe, CommonModule, isPlatformBrowser, DOCUMENT } from '@angular/common';
import { Observable, Subscription } from 'rxjs';
import { BreadCrumbsComponent } from '../../shared/bread-crumbs/bread-crumbs.component';
import { CarouselComponent, CarouselItem } from '../../components/carousel/carousel.component';
import { TableComponent } from '../../components/table/table.component';
import { LoaderComponent } from '../../shared/loader/loader.component';
import { environment } from '../../../environments/environment';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SeoService } from '../../services/seo/seo.service';
import { BreadCrumbsService } from '../../services/bread-crumbs/bread-crumbs.service';
import { AgentsService } from '../../services/agents/agents.service';
import { productTables } from './product-tables';
import { AnalyticsService } from '../../services/analytics/analytics.service';

interface MediaGalleryItem {
  id: number;
  url: string;
  title: string;
  type: 'image' | 'video';
  mime_type: string;
  size_bytes: number;
  sort_order: number;
}

@Component({
  selector: 'app-details-page',
  standalone: true,
  imports: [
    A11yModule,
    AngularSvgIconModule,
    AsyncPipe,
    BreadCrumbsComponent,
    CommonModule,
    CarouselComponent,
    TableComponent,
    LoaderComponent
  ],
  templateUrl: './details-page.component.html',
  styleUrl: './details-page.component.scss'
})
export class DetailsPageComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private document = inject(DOCUMENT);
  private detailRequest?: Subscription;
  private views = inject(CatalogViewsService);
  private viewEvent?: Subscription;
  public errorTitle = '';
  private route = inject(ActivatedRoute);
  private productService = inject(ProductsService);
  public productEntity!: TProductCardDetails;
  public loading = false;
  private dialog = inject(MatDialog);
  private cartService = inject(CartService);
  private sanitizer = inject(DomSanitizer);
  private seoService = inject(SeoService);
  private breadCrumbsService = inject(BreadCrumbsService);
  private agentService = inject(AgentsService);
  private analytics = inject(AnalyticsService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  
  carouselItems: CarouselItem[] = [];
  galleryItems: MediaGalleryItem[] = [];
  previewItems: MediaGalleryItem[] = [];
  compactTables = false;
  private previousOverflow = '';
  private previousFocus: HTMLElement | null = null;
  Math = Math; 
  environment = environment;
  
  public parsedAssortmentHtml: SafeHtml = '';
  public parsedCharacteristicsHtml: SafeHtml = '';
  public extraAttributes: TProductCardDetails['attributes'] = [];
  public hasSpecsTable = false;
  public hasAssortmentTable = false;
  public breadScrumbs: any[] = [];
  
  previewVisible = false;
  previewMedia: MediaGalleryItem | null = null;
  currentIndex: number = 0;
  
  scale: number = 1;
  position = { x: 0, y: 0 };
  isDragging = false;
  dragStart = { x: 0, y: 0 };
  imageLoaded = false;
  
  touchStartDistance: number = 0;
  initialScale: number = 1;
  touchStartPosition = { x: 0, y: 0 };
  initialPosition = { x: 0, y: 0 };
  isTouching: boolean = false;

  activeView: string = 'view1';

  switchView(view: string) {
    this.activeView = view;
  }

  public agentList$ = this.agentService.getAgentsList$();

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => { if (this.previewVisible) this.closePreview(); });
    this.destroyRef.onDestroy(() => this.viewEvent?.unsubscribe());
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((paramMap) => {
    this.detailRequest?.unsubscribe();
    this.viewEvent?.unsubscribe();
    if (this.previewVisible) this.closePreview();
    this.errorTitle = '';
    this.parsedAssortmentHtml = this.parsedCharacteristicsHtml = '';
    this.carouselItems = [];
    this.loading = true;
      const slug = paramMap.get('id');
      
      if (slug) {
        this.detailRequest = this.productService.getProductDetails$(slug).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (res) => {
            this.seoService.product(res);
            
            this.breadScrumbs = res.breadcrumbs || [];

            this.breadCrumbsService.pushBreadcrumb(res.name, '', false)

            this.productEntity = res;
            this.viewEvent = this.views.track('products', res.id);
            this.loading = false;
            this.itemIsAdded$ = this.cartService.itemIsAdded$(res.id);
            
            const specs = productTables(this.document, this.sanitizer, res.characteristics_html, res.attributes || []);
            const assortment = productTables(this.document, this.sanitizer, res.assortment_html);
            this.parsedCharacteristicsHtml = specs.html;
            this.extraAttributes = specs.attributes;
            this.hasSpecsTable = specs.hasTable || specs.attributes.length > 0;
            this.parsedAssortmentHtml = assortment.html;
            this.hasAssortmentTable = assortment.hasTable;

            if (res.media_list) {
              this.carouselItems = [];
              res.media_list.forEach((item) => {
                this.carouselItems.push({
                  id: item.id,
                  image: item.url,
                  alt: item.alt_text || res.name,
                });
              });
            }
            
            this.initGallery(res);
          },
          error: (err) => {
            this.errorTitle = this.seoService.pageError(err.status);
            this.loading = false;
          }
        });
      } else {
        console.warn('ID не найден в параметрах URL');
      }
    });
  }

  private initGallery(product: TProductCardDetails): void {
    this.galleryItems = [];
    
    if (product.gallery && product.gallery.length > 0) {
      product.gallery.forEach((galleryItem: any) => {
        let type: 'image' | 'video' = 'image';
        
        if (galleryItem.file_kind === 'video' || galleryItem.mime_type?.startsWith('video/')) {
          type = 'video';
        } else if (galleryItem.file_kind === 'image' || galleryItem.mime_type?.startsWith('image/')) {
          type = 'image';
        }
        
        this.galleryItems.push({
          id: galleryItem.id,
          url: galleryItem.url,
          title: galleryItem.title || `${type === 'video' ? 'Видео' : 'Изображение'} ${galleryItem.id}`,
          type: type,
          mime_type: galleryItem.mime_type,
          size_bytes: galleryItem.size_bytes || 0,
          sort_order: galleryItem.sort_order || 0
        });
      });
    }
    
    this.galleryItems.sort((a, b) => {
      if (a.sort_order !== b.sort_order) {
        return a.sort_order - b.sort_order;
      }
      return a.id - b.id;
    });
  }

  public itemIsAdded$!: Observable<boolean>;

  openSendRequestModal(): void {
    this.analytics.reachGoal('ym-open-leadform', {
      form: 'product_request',
      product_id: String(this.productEntity.id),
    });
    const dialogus = this.dialog.open(RequestModalComponent, {
      height: '405px',
      width: '550px',
      data: {
        name: this.productEntity.name
      }
    });

    dialogus.afterClosed().subscribe(result => {
    });
  }

  addToCart(id: number): void {
    this.cartService.addToCart(id);
    this.analytics.trackAddToCart({
      id,
      name: this.productEntity.name,
      price: this.productEntity.price,
    });
  }

  downloadCertificate(cert: any): void {
    const url = `${environment.baseUrl}${cert.url}`;
    const fileName = this.getFileName(cert);
    
    fetch(url)
      .then(response => response.blob())
      .then(blob => {
        const link = document.createElement('a');
        const objectUrl = window.URL.createObjectURL(blob);
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(objectUrl);
      })
      .catch(error => {
        console.error('Ошибка при загрузке файла:', error);
        window.open(url, '_blank');
      });
  }

  getFileName(cert: any): string {
    const urlParts = cert.url.split('/');
    const originalFileName = urlParts[urlParts.length - 1];
    
    if (originalFileName.includes('.')) {
      return originalFileName;
    }
    return `${cert.title.replace(/[^a-zа-яё0-9]/gi, '_')}.pdf`;
  }

  openCarouselPreview(index: number): void {
    const items: MediaGalleryItem[] = this.carouselItems.map((item, i) => ({
      id: item.id, url: item.image, title: item.alt || this.productEntity.name,
      type: 'image', mime_type: 'image/*', size_bytes: 0, sort_order: i,
    }));
    if (items[index]) this.openMediaPreview(items[index], index, items);
  }

  openMediaPreview(mediaItem: MediaGalleryItem, index: number, items = this.galleryItems): void {
    if (!this.isBrowser) return;

    this.previewMedia = mediaItem;
    this.previewItems = items;
    this.previousOverflow = document.body.style.overflow;
    this.previousFocus = document.activeElement as HTMLElement;
    this.currentIndex = index;
    this.previewVisible = true;
    this.resetZoom();
    
    document.body.style.overflow = 'hidden';

    var element = document.body.getElementsByClassName('container__wrap')[0];
    if (element) {
      (element as HTMLElement).style.display = 'none';
    }
  }

  closePreview(): void {
    if (!this.isBrowser) return;

    this.previewVisible = false;
    this.previewMedia = null;
    this.resetZoom();
    document.body.style.overflow = this.previousOverflow;
    this.previousFocus?.focus();

    var element = document.body.getElementsByClassName('container__wrap')[0];
    if (element) {
      (element as HTMLElement).style.display = '';
    }
  }

  nextItem(): void {
    if (this.currentIndex < this.previewItems.length - 1) {
      this.currentIndex++;
      this.previewMedia = this.previewItems[this.currentIndex];
      this.resetZoom();
    }
  }

  prevItem(): void {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.previewMedia = this.previewItems[this.currentIndex];
      this.resetZoom();
    }
  }

  resetZoom(): void {    
    this.scale = 1;
    this.position = { x: 0, y: 0 };
  }

  zoomIn(): void {
    if (this.scale < 3) {
      this.scale = Math.min(3, this.scale + 0.5);
    }
  }

  zoomOut(): void {
    if (this.scale > 1) {
      this.scale = Math.max(1, this.scale - 0.5);
    } else {
      this.resetZoom();
    }
  }

  private getTouchDistance(touches: TouchList): number {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  startDragging(event: MouseEvent): void {
    if (this.scale > 1) {
      this.isDragging = true;
      this.dragStart = { x: event.clientX - this.position.x, y: event.clientY - this.position.y };
      event.preventDefault();
    }
  }

  onDragging(event: MouseEvent): void {    
    if (this.isDragging && this.scale > 1) {      
      this.position = {
        x: event.clientX - this.dragStart.x,
        y: event.clientY - this.dragStart.y
      };
      
      const maxX = (this.scale - 1) * 250;
      const maxY = (this.scale - 1) * 250;
      this.position.x = Math.min(Math.max(this.position.x, -maxX), maxX);
      this.position.y = Math.min(Math.max(this.position.y, -maxY), maxY);
    }
  }

  stopDragging(): void {
    this.isDragging = false;
  }

  onWheel(event: WheelEvent): void {
    if (this.previewMedia?.type === 'image') {
      event.preventDefault();
      if (event.deltaY < 0) {
        this.zoomIn();
      } else {
        this.zoomOut();
      }
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.previewVisible) return;
    
    if (event.key === 'ArrowLeft') {
      this.prevItem();
    } else if (event.key === 'ArrowRight') {
      this.nextItem();
    } else if (event.key === 'Escape') {
      this.closePreview();
    } else if (event.key === '+' || event.key === '=') {
      this.zoomIn();
    } else if (event.key === '-' || event.key === '_') {
      this.zoomOut();
    }
  }

  onImageLoad(): void {
    this.imageLoaded = true;
  }

touchStartX: number = 0;
touchStartY: number = 0;
touchEndX: number = 0;
touchEndY: number = 0;
isSwiping: boolean = false;
minSwipeDistance: number = 50; 


onTouchStart(event: TouchEvent): void {
  if (this.previewMedia?.type !== 'image') return;
  
  const touches = event.touches;
  
  if (touches.length === 1) {
    this.touchStartX = touches[0].clientX;
    this.touchStartY = touches[0].clientY;
  }
  
  if (touches.length === 2) {
    event.preventDefault();
    this.touchStartDistance = this.getTouchDistance(touches);
    this.initialScale = this.scale;
    this.isTouching = true;
    this.isSwiping = false;
  } else if (touches.length === 1 && this.scale > 1) {
    event.preventDefault();
    this.isDragging = true;
    this.touchStartPosition = {
      x: touches[0].clientX - this.position.x,
      y: touches[0].clientY - this.position.y
    };
    this.initialPosition = { ...this.position };
    this.isSwiping = false;
  } else if (touches.length === 1 && this.scale === 1) {
    this.isSwiping = true;
    this.isDragging = false;
  }
}

onTouchMove(event: TouchEvent): void {
  if (this.previewMedia?.type !== 'image') return;
  
  const touches = event.touches;
  
  if (touches.length === 2 && this.isTouching) {
    event.preventDefault();
    const currentDistance = this.getTouchDistance(touches);
    const scaleChange = currentDistance / this.touchStartDistance;
    let newScale = this.initialScale * scaleChange;
    newScale = Math.min(3, Math.max(1, newScale));
    
    if (newScale !== this.scale) {
      this.scale = newScale;
      
      if (this.scale === 1) {
        this.position = { x: 0, y: 0 };
        this.isSwiping = true;
        this.isDragging = false;
      } else {
        this.isSwiping = false;
      }
    }
  } else if (touches.length === 1 && this.isDragging && this.scale > 1) {
    event.preventDefault();
    this.position = {
      x: touches[0].clientX - this.touchStartPosition.x,
      y: touches[0].clientY - this.touchStartPosition.y
    };
    
    const maxX = (this.scale - 1) * 250;
    const maxY = (this.scale - 1) * 250;
    this.position.x = Math.min(Math.max(this.position.x, -maxX), maxX);
    this.position.y = Math.min(Math.max(this.position.y, -maxY), maxY);
  }
}

onTouchEnd(event: TouchEvent): void {
  if (this.scale === 1 && this.isSwiping && !this.isDragging && !this.isTouching) {
    const touch = event.changedTouches[0];
    if (touch) {
      const deltaX = touch.clientX - this.touchStartX;
      const deltaY = touch.clientY - this.touchStartY;
      
      if (Math.abs(deltaX) > this.minSwipeDistance && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > 0) {
          this.prevItem();
        } else {
          this.nextItem();
        }
      }
    }
  }
  
  this.isDragging = false;
  this.isTouching = false;
  this.isSwiping = false;
}

onVideoTouchStart(event: TouchEvent): void {
  this.touchStartX = event.touches[0].clientX;
  this.touchStartY = event.touches[0].clientY;
  this.isSwiping = true;
}

onVideoTouchEnd(event: TouchEvent): void {
  if (this.isSwiping) {
    const touch = event.changedTouches[0];
    if (touch) {
      const deltaX = touch.clientX - this.touchStartX;
      const deltaY = touch.clientY - this.touchStartY;
      
      if (Math.abs(deltaX) > this.minSwipeDistance && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > 0) {
          this.prevItem();
        } else {
          this.nextItem();
        }
      }
    }
  }
  this.isSwiping = false;
}
}
