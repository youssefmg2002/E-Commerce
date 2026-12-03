import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAccountMenu()',
  },
})
export class Navbar {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly toastr = inject(ToastrService);

  private readonly accountMenu = viewChild<ElementRef<HTMLElement>>('accountMenu');

  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;
  readonly cartCount = this.cartService.numOfCartItems;
  readonly wishlistCount = this.wishlistService.count;

  readonly isMobileMenuOpen = signal(false);
  readonly isAccountMenuOpen = signal(false);
  readonly searchQuery = signal('');

  readonly categories = [
    { name: 'Electronics', id: '6439d2d167d9aa4ca970649f' },
    { name: "Women's Fashion", id: '6439d58a0049ad0b52b9003f' },
    { name: "Men's Fashion", id: '6439d5b90049ad0b52b90048' },
    { name: 'Beauty & Health', id: '6439d30b67d9aa4ca97064b1' },
  ];

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  toggleAccountMenu(): void {
    this.isAccountMenuOpen.update((open) => !open);
  }

  closeAccountMenu(): void {
    this.isAccountMenuOpen.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.isAccountMenuOpen()) return;
    const menuEl = this.accountMenu()?.nativeElement;
    if (menuEl && !menuEl.contains(event.target as Node)) {
      this.closeAccountMenu();
    }
  }

  onSearch(): void {
    const query = this.searchQuery().trim();
    this.closeMobileMenu();
    this.router.navigate(['/products'], {
      queryParams: query ? { search: query } : {},
    });
  }

  signOut(): void {
    this.authService.logout();
    this.closeAccountMenu();
    this.closeMobileMenu();
    this.toastr.info('You have been signed out.', 'Signed Out');
    this.router.navigate(['/login']);
  }
}
