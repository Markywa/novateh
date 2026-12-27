import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/main-page/main-page.component').then(m => m.MainPageComponent),
    data: { breadcrumb: 'Главная' },
    children: [
        {
            path: '',
            loadComponent: () => import('./pages/welcome/welcome.component').then(m => m.WelcomeComponent),
            pathMatch: 'full'
        },
      {
        path: 'about',
        loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent),
        data: { breadcrumb: 'О компании' }
      },
      {
        path: 'news',
        loadComponent: () => import('./pages/news/news.component').then(m => m.NewsComponent),
        data: { breadcrumb: 'Новости' }
      },
      {
        path: 'news/:id',
        loadComponent: () => import('./pages/news-detail/news-detail.component').then(m => m.NewsDetailComponent),
        data: { breadcrumb: 'Новость' },
      },
      {
        path: 'contacts',
        loadComponent: () => import('./pages/contacts/contacts.component').then(m => m.ContactsComponent),
        data: { breadcrumb: 'Контакты' }
      },
      {
        path: 'certificates',
        redirectTo: 'catalog',
        pathMatch: 'full'
      },
      { path: 'promtehizol', redirectTo: 'brand/promtehizol', pathMatch: 'full' },
      {
        path: 'catalog',
        loadComponent: () => import('./pages/catalog/catalog.component').then(m => m.CatalogComponent),
        data: { breadcrumb: 'Каталог' }
      },
      {
        path: 'welcome',
        redirectTo: '',
        pathMatch: 'full'
      },
      {
        path: 'shopping-cart',
        loadComponent: () => import('./pages/shopping-cart/shopping-cart.component').then(m => m.ShoppingCartComponent),
        data: { breadcrumb: 'Корзина' }
      },
      {
        path: 'product/:id',
        loadComponent: () => import('./pages/details-page/details-page.component').then(m => m.DetailsPageComponent),
        data: { breadcrumb: 'Товар' }
      },
      {
        path: 'brand/:slug',
        loadComponent: () => import('./pages/producer-products/producer-products.component').then(m => m.ProducerProductsComponent),
        data: { breadcrumb: 'Производитель' }
      },
      {
        path: 'group/:slug',
        loadComponent: () => import('./pages/group-page/group-page.component').then(m => m.GroupPageComponent),
        data: { breadcrumb: 'Группа' }
      },
      {
        path: 'personal-data',
        loadComponent: () => import('./pages/personal-data/personal-data.component').then(m => m.PersonalDataComponent),
        data: { breadcrumb: 'Персональные данные' }
      },
      {
        path: 'privacy-policy',
        loadComponent: () => import('./pages/privacy-policy/privacy-policy.component').then(m => m.PrivacyPolicyComponent),
        data: { breadcrumb: 'Политика в отношении обработки персональных данных и конфиденциальности' }
      },
      { path: '**', loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFoundComponent) },
    ]
  },

];
