import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  computed,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../environments/environment';
import { Product } from '../models/product';
import { AuthService } from './auth.service';

export interface WishlistGetResponse {
  status: string;
  count: number;
  data: Product[];
}

export interface WishlistMutationResponse {
  status: string;
  message: string;
  data: string[];
}

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _items = signal<Product[]>([]);
  private readonly _ids = signal<Set<string>>(new Set());
  private readonly _isLoading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _pendingIds = signal<Set<string>>(new Set());

  readonly items = this._items.asReadonly();
  readonly ids = this._ids.asReadonly();
  readonly count = computed(() => this._ids().size);
  readonly isLoading = this._isLoading.asReadonly();
  readonly hasLoaded = this._hasLoaded.asReadonly();
  readonly pendingIds = this._pendingIds.asReadonly();

  constructor() {
    effect(() => {
      const token = this.authService.token();
      if (!isPlatformBrowser(this.platformId)) return;

      if (token) {
        untracked(() => this.loadWishlist());
      } else {
        untracked(() => this.clearState());
      }
    });
  }

  loadWishlist(silent = false): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const token = this.authService.token();
    if (!token) {
      this.clearState();
      return;
    }

    if (!silent) {
      this._isLoading.set(true);
    }

    this.http
      .get<WishlistGetResponse>(`${environment.baseUrl}/v1/wishlist`)
      .subscribe({
        next: (res) => {
          const products = res?.data ?? [];
          this._items.set(products);
          this._ids.set(new Set(products.map((p) => p._id)));
          this._hasLoaded.set(true);
          this._isLoading.set(false);
        },
        error: () => {
          this._isLoading.set(false);
        },
      });
  }

  isInWishlist(productId: string): boolean {
    return this._ids().has(productId);
  }

  isPending(productId: string): boolean {
    return this._pendingIds().has(productId);
  }

  addToWishlist(product: Product | string): void {
    const productId = typeof product === 'string' ? product : product._id;
    const title = typeof product === 'string' ? null : product.title;

    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to save items to your wishlist.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    const token = this.authService.token();
    if (!token || this.isPending(productId)) return;

    this.setPending(productId, true);

    this.http
      .post<WishlistMutationResponse>(`${environment.baseUrl}/v1/wishlist`, { productId })
      .subscribe({
        next: (res) => {
          const updatedIds = Array.isArray(res?.data)
            ? new Set(res.data)
            : new Set([...this._ids(), productId]);
          this._ids.set(updatedIds);

          if (typeof product !== 'string') {
            this._items.update((list) =>
              list.some((item) => item._id === productId) ? list : [...list, product],
            );
          }

          this.loadWishlist(true);
          this.setPending(productId, false);
          this.toastr.success(
            title ? `"${title}" added to your wishlist.` : 'Added to your wishlist.',
            'Wishlist',
          );
        },
        error: (err) => {
          this.setPending(productId, false);
          this.toastr.error(err?.error?.message || 'Failed to add item to wishlist.', 'Error');
        },
      });
  }

  removeFromWishlist(product: Product | string): void {
    const productId = typeof product === 'string' ? product : product._id;
    const title = typeof product === 'string' ? null : product.title;

    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to manage your wishlist.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    const token = this.authService.token();
    if (!token || this.isPending(productId)) return;

    this.setPending(productId, true);

    this.http
      .delete<WishlistMutationResponse>(`${environment.baseUrl}/v1/wishlist/${productId}`)
      .subscribe({
        next: (res) => {
          if (Array.isArray(res?.data)) {
            this._ids.set(new Set(res.data));
          } else {
            this._ids.update((prev) => {
              const next = new Set(prev);
              next.delete(productId);
              return next;
            });
          }

          this._items.update((list) => list.filter((item) => item._id !== productId));
          this.setPending(productId, false);
          this.toastr.info(
            title ? `"${title}" removed from your wishlist.` : 'Removed from your wishlist.',
            'Wishlist',
          );
        },
        error: (err) => {
          this.setPending(productId, false);
          this.toastr.error(
            err?.error?.message || 'Failed to remove item from wishlist.',
            'Error',
          );
        },
      });
  }

  toggleWishlist(product: Product | string): void {
    const productId = typeof product === 'string' ? product : product._id;
    if (!this.authService.isLoggedIn()) {
      this.addToWishlist(product);
      return;
    }

    if (this.isInWishlist(productId)) {
      this.removeFromWishlist(product);
    } else {
      this.addToWishlist(product);
    }
  }

  clearState(): void {
    this._items.set([]);
    this._ids.set(new Set());
    this._pendingIds.set(new Set());
    this._isLoading.set(false);
    this._hasLoaded.set(false);
  }

  private setPending(productId: string, pending: boolean): void {
    this._pendingIds.update((prev) => {
      const next = new Set(prev);
      if (pending) {
        next.add(productId);
      } else {
        next.delete(productId);
      }
      return next;
    });
  }
}
