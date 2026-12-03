import { Routes } from '@angular/router';
import { authGuard } from './core/gaurds/auth-guard';
import { geustGuard } from './core/gaurds/geust-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },

  // Main pages (public)
  {
    path: 'home',
    loadComponent: () => import('./features/pages/home/home').then((m) => m.Home),
    title: 'FreshCart | Home',
  },
  {
    path: 'products',
    loadComponent: () => import('./features/pages/products/products').then((m) => m.Products),
    title: 'FreshCart | Products',
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/pages/product-details/product-details').then((m) => m.ProductDetails),
    title: 'FreshCart | Product Details',
  },
  {
    path: 'categories',
    loadComponent: () => import('./features/pages/categories/categories').then((m) => m.Categories),
    title: 'FreshCart | Categories',
  },
  {
    path: 'categories/:id',
    loadComponent: () => import('./features/pages/categories/categories').then((m) => m.Categories),
    title: 'FreshCart | Subcategories',
  },
  {
    path: 'brands',
    loadComponent: () => import('./features/pages/brands/brands').then((m) => m.Brands),
    title: 'FreshCart | Brands',
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/pages/contact/contact').then((m) => m.Contact),
    title: 'FreshCart | Contact Us',
  },

  // Protected pages (require authentication)
  {
    path: 'cart',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pages/cart/cart').then((m) => m.Cart),
    title: 'FreshCart | Cart',
  },
  {
    path: 'wishlist',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pages/wishlist/wishlist').then((m) => m.Wishlist),
    title: 'FreshCart | Wishlist',
  },
  {
    path: 'checkout',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pages/checkout/checkout').then((m) => m.Checkout),
    title: 'FreshCart | Checkout',
  },
  {
    path: 'orders',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pages/orders/orders').then((m) => m.Orders),
    title: 'FreshCart | Orders',
  },
  {
    path: 'allorders',
    redirectTo: 'orders',
    pathMatch: 'full',
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./features/pages/profile/profile').then((m) => m.Profile),
    title: 'FreshCart | My Account',
    children: [
      { path: '', redirectTo: 'addresses', pathMatch: 'full' },
      {
        path: 'addresses',
        loadComponent: () =>
          import('./features/pages/profile/components/addresses/addresses').then(
            (m) => m.Addresses,
          ),
        title: 'FreshCart | My Addresses',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/pages/profile/components/settings/settings').then((m) => m.Settings),
        title: 'FreshCart | Account Settings',
      },
    ],
  },

  // Auth pages (guests only)
  {
    path: 'login',
    canActivate: [geustGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
    title: 'FreshCart | Sign In',
  },
  {
    path: 'register',
    canActivate: [geustGuard],
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
    title: 'FreshCart | Sign Up',
  },
  {
    path: 'forget-password',
    canActivate: [geustGuard],
    loadComponent: () =>
      import('./features/auth/forget-password/forget-password').then((m) => m.ForgetPassword),
    title: 'FreshCart | Forget Password',
  },

  // Wildcard (404)
  {
    path: '**',
    loadComponent: () => import('./features/pages/not-found/not-found').then((m) => m.NotFound),
    title: 'FreshCart | Not Found',
  },
];
