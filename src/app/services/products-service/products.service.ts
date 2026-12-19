import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TProductsContent = {
  id: number,
  sku: string,
  name: string,
  price: number,
  currency: string,
  description: string,
  group_id: number,
  brand_id: number,
  media: string,
  available: true,
  slug: string,
}

export type TProductCardDetails = {
  id: number,
  sku: string,
  name: string,
  price: string,
  currency: string,
  description: string,
  group_id: number,
  brand_id: number,
  media: string[],
  available: boolean,
  search_tsv: string,
  media_list: TProductMedia[],
  attributes: TProductAttributes[],
  certificates_list: any[],
  gallery: any;
  assortment_html: string;
  seo: any;
  characteristics_html: string;
  slug: string;
  breadcrumbs: Record<string, any>[];
}

export type TProductMedia = {
  id: number,
  product_id: number,
  storage_path: string,
  url: string,
  mime_type: string,
  size_bytes: any,
  variants: any,
  is_primary: boolean,
  alt_text: any
}

export type TProductAttributes = {
  id: number,
  name: string,
  unit: string | null,
  value: string | number | null
}

export type TCatalogProductsPage = {
  pagination: {
    count: number;
    page: number;
    page_size: number;
    pages: number;
  };
  results: TProductsContent[];
}

@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private http = inject(HttpClient);

  getProductsList$(name?: string, popular?: boolean): Observable<TProductsContent[]> {
    let httpParams = new HttpParams()
    if(name){
      httpParams = httpParams.append('name', name)
    }

    if(popular){
      httpParams = httpParams.append('popular', popular)
    }

    return this.http.get<TProductsContent[]>(`${environment.baseUrl}/v1/products`, { params: httpParams })
  }

  getCatalogPage$(page: number, pageSize: number): Observable<TCatalogProductsPage> {
    return this.http.post<TCatalogProductsPage>(`${environment.baseUrl}/v1/catalog/results`, {
      context: {},
      filters: {},
      page,
      page_size: pageSize,
      sort: 'name_asc'
    });
  }

  getProductDetails$(slug: string | number): Observable<TProductCardDetails>{
    return this.http.get<TProductCardDetails>(`${environment.baseUrl}/v1/products/${slug}`)
  }
}
