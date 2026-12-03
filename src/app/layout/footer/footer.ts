import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  readonly currentYear = new Date().getFullYear();

  readonly features = [
    {
      icon: 'fa-solid fa-truck',
      title: 'Free Shipping',
      subtitle: 'On orders over 500 EGP',
    },
    {
      icon: 'fa-solid fa-rotate-left',
      title: 'Easy Returns',
      subtitle: '14-day return policy',
    },
    {
      icon: 'fa-solid fa-shield-halved',
      title: 'Secure Payment',
      subtitle: '100% secure checkout',
    },
    {
      icon: 'fa-solid fa-headset',
      title: '24/7 Support',
      subtitle: 'Contact us anytime',
    },
  ];

  readonly shopLinks = [
    { label: 'All Products', path: '/products', queryParams: {} },
    { label: 'Categories', path: '/categories', queryParams: {} },
    { label: 'Brands', path: '/brands', queryParams: {} },
    { label: 'Electronics', path: '/products', queryParams: { category: '6439d2d167d9aa4ca970649f' } },
    { label: "Men's Fashion", path: '/products', queryParams: { category: '6439d5b90049ad0b52b90048' } },
    { label: "Women's Fashion", path: '/products', queryParams: { category: '6439d58a0049ad0b52b9003f' } },
  ];

  readonly accountLinks = [
    { label: 'My Account', path: '/profile' },
    { label: 'Order History', path: '/orders' },
    { label: 'Wishlist', path: '/wishlist' },
    { label: 'Shopping Cart', path: '/cart' },
    { label: 'Sign In', path: '/login' },
    { label: 'Create Account', path: '/register' },
  ];
}
