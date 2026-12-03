import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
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
import { Brand, Category, Product, Subcategory } from '../models/product';
import { AuthService } from './auth.service';

export interface CartProduct {
  _id: string;
  id: string;
  title: string;
  quantity: number;
  imageCover: string;
  ratingsAverage: number;
  category?: Category;
  brand?: Brand;
  subcategory?: Subcategory[];
}

export interface CartItem {
  count: number;
  _id: string;
  product: CartProduct;
  price: number;
}

export interface CartData {
  _id: string;
  cartOwner: string;
  products: CartItem[];
  totalCartPrice: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartResponse {
  status: string;
  message?: string;
  numOfCartItems: number;
  cartId?: string;
  data?: CartData;
}

export interface CartAddResponse {
  status: string;
  message?: string;
  numOfCartItems: number;
  cartId?: string;
  data?: {
    _id: string;
    cartOwner: string;
    products: { count: number; _id: string; product: string | CartProduct; price: number }[];
    totalCartPrice: number;
  };
}

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _items = signal<CartItem[]>([]);
  private readonly _productIds = signal<Set<string>>(new Set());
  private readonly _numOfCartItems = signal(0);
  private readonly _totalCartPrice = signal(0);
  private readonly _cartId = signal<string | null>(null);
  private readonly _isLoading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _isClearing = signal(false);
  private readonly _pendingIds = signal<Set<string>>(new Set());

  readonly items = this._items.asReadonly();
  readonly productIds = this._productIds.asReadonly();
  readonly numOfCartItems = this._numOfCartItems.asReadonly();
  readonly totalCartPrice = this._totalCartPrice.asReadonly();
  readonly cartId = this._cartId.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly hasLoaded = this._hasLoaded.asReadonly();
  readonly isClearing = this._isClearing.asReadonly();
  readonly pendingIds = this._pendingIds.asReadonly();

  constructor() {
    effect(() => {
      const token = this.authService.token();
      if (!isPlatformBrowser(this.platformId)) return;

      if (token) {
        untracked(() => this.loadCart());
      } else {
        untracked(() => this.clearState());
      }
    });
  }

  loadCart(silent = false): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (!this.authService.token()) {
      this.clearState();
      return;
    }

    if (!silent) {
      this._isLoading.set(true);
    }

    this.http.get<CartResponse>(`${environment.baseUrl}/v2/cart`).subscribe({
      next: (res) => {
        this.applyPopulatedResponse(res);
        this._isLoading.set(false);
      },
      error: (err) => {
        if (err?.status === 404) {
          this._items.set([]);
          this._productIds.set(new Set());
          this._numOfCartItems.set(0);
          this._totalCartPrice.set(0);
          this._cartId.set(null);
          this._hasLoaded.set(true);
        }
        this._isLoading.set(false);
      },
    });
  }

  isInCart(productId: string): boolean {
    return this._productIds().has(productId);
  }

  isPending(productId: string): boolean {
    return this._pendingIds().has(productId);
  }

  getItemQuantity(productId: string): number {
    const match = this._items().find((item) => item.product?._id === productId);
    return match?.count ?? 0;
  }

  addToCart(product: Product | CartProduct | string, quantity = 1, onSuccess?: () => void): void {
    const productId = typeof product === 'string' ? product : product._id;
    const title = typeof product === 'string' ? null : product.title;

    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to add items to your cart.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    if (!this.authService.token() || this.isPending(productId)) return;

    const existingCount = this.getItemQuantity(productId);
    this.setPending(productId, true);

    this.http
      .post<CartAddResponse>(`${environment.baseUrl}/v2/cart`, { productId })
      .subscribe({
        next: (res) => {
          const products = res?.data?.products ?? [];
          const ids = new Set<string>(
            products
              .map((p) => (typeof p.product === 'string' ? p.product : p.product?._id))
              .filter((id): id is string => Boolean(id)),
          );
          ids.add(productId);

          this._productIds.set(ids);
          this._numOfCartItems.set(res?.numOfCartItems ?? ids.size);
          this._totalCartPrice.set(res?.data?.totalCartPrice ?? this._totalCartPrice());
          this._cartId.set(res?.cartId ?? res?.data?._id ?? this._cartId());

          if (quantity > 1) {
            const targetCount = existingCount + quantity;
            this.http
              .put<CartResponse>(`${environment.baseUrl}/v2/cart/${productId}`, {
                count: targetCount,
              })
              .subscribe({
                next: (putRes) => {
                  this.applyPopulatedResponse(putRes);
                  this.setPending(productId, false);
                  this.toastr.success(
                    title ? `"${title}" added to your cart.` : 'Product added to your cart.',
                    'Cart',
                  );
                  onSuccess?.();
                },
                error: (err) => {
                  this.loadCart(true);
                  this.setPending(productId, false);
                  this.toastr.error(
                    err?.error?.message || 'Failed to update cart quantity.',
                    'Error',
                  );
                },
              });
          } else {
            this.loadCart(true);
            this.setPending(productId, false);
            this.toastr.success(
              title ? `"${title}" added to your cart.` : 'Product added to your cart.',
              'Cart',
            );
            onSuccess?.();
          }
        },
        error: (err) => {
          this.setPending(productId, false);
          this.toastr.error(err?.error?.message || 'Failed to add product to cart.', 'Error');
        },
      });
  }

  updateItemQuantity(productId: string, count: number): void {
    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to manage your cart.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    if (!this.authService.token() || this.isPending(productId) || count < 1) return;

    this.setPending(productId, true);

    this.http
      .put<CartResponse>(`${environment.baseUrl}/v2/cart/${productId}`, { count })
      .subscribe({
        next: (res) => {
          this.applyPopulatedResponse(res);
          this.setPending(productId, false);
        },
        error: (err) => {
          this.setPending(productId, false);
          this.toastr.error(err?.error?.message || 'Failed to update item quantity.', 'Error');
        },
      });
  }

  removeItem(productId: string, title?: string): void {
    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to manage your cart.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    if (!this.authService.token() || this.isPending(productId)) return;

    this.setPending(productId, true);

    this.http.delete<CartResponse>(`${environment.baseUrl}/v2/cart/${productId}`).subscribe({
      next: (res) => {
        this.applyPopulatedResponse(res);
        this.setPending(productId, false);
        this.toastr.info(
          title ? `"${title}" removed from your cart.` : 'Item removed from your cart.',
          'Cart',
        );
      },
      error: (err) => {
        this.setPending(productId, false);
        this.toastr.error(err?.error?.message || 'Failed to remove item from cart.', 'Error');
      },
    });
  }

  clearCart(): void {
    if (!this.authService.isLoggedIn()) {
      this.toastr.info('Please sign in to manage your cart.', 'Sign In Required');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    if (!this.authService.token() || this._isClearing()) return;

    this._isClearing.set(true);

    this.http.delete<{ message?: string }>(`${environment.baseUrl}/v2/cart`).subscribe({
      next: () => {
        this._items.set([]);
        this._productIds.set(new Set());
        this._numOfCartItems.set(0);
        this._totalCartPrice.set(0);
        this._cartId.set(null);
        this._hasLoaded.set(true);
        this._isClearing.set(false);
        this.toastr.info('Your cart has been cleared.', 'Cart');
      },
      error: (err) => {
        this._isClearing.set(false);
        this.toastr.error(err?.error?.message || 'Failed to clear your cart.', 'Error');
      },
    });
  }

  clearState(): void {
    this._items.set([]);
    this._productIds.set(new Set());
    this._numOfCartItems.set(0);
    this._totalCartPrice.set(0);
    this._cartId.set(null);
    this._pendingIds.set(new Set());
    this._isLoading.set(false);
    this._hasLoaded.set(false);
    this._isClearing.set(false);
  }

  private applyPopulatedResponse(res: CartResponse | null | undefined): void {
    const products = res?.data?.products ?? [];
    this._items.set(products);
    this._productIds.set(
      new Set(products.map((item) => item.product?._id).filter((id): id is string => Boolean(id))),
    );
    this._numOfCartItems.set(res?.numOfCartItems ?? products.length);
    this._totalCartPrice.set(res?.data?.totalCartPrice ?? 0);
    this._cartId.set(res?.cartId ?? res?.data?._id ?? null);
    this._hasLoaded.set(true);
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
