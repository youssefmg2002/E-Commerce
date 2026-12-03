import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, PLATFORM_ID, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { CartProduct } from './cart.service';

export interface ShippingAddress {
  details: string;
  phone: string;
  city: string;
}

export interface OrderItem {
  count: number;
  _id: string;
  price: number;
  product: CartProduct;
}

export interface Order {
  _id: string;
  id: number;
  createdAt: string;
  updatedAt?: string;
  totalOrderPrice: number;
  shippingPrice?: number;
  taxPrice?: number;
  paymentMethodType: 'cash' | 'card' | string;
  isPaid: boolean;
  isDelivered: boolean;
  paidAt?: string;
  shippingAddress?: ShippingAddress;
  cartItems: OrderItem[];
}

export interface CheckoutSessionResponse {
  status: string;
  session?: {
    url: string;
    success_url?: string;
    cancel_url?: string;
  };
}

export interface CashOrderResponse {
  status: string;
  data?: Order;
}

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _orders = signal<Order[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _hasLoaded = signal(false);

  readonly orders = this._orders.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly hasLoaded = this._hasLoaded.asReadonly();

  constructor() {
    effect(() => {
      const token = this.authService.token();
      if (!isPlatformBrowser(this.platformId)) return;

      if (!token) {
        untracked(() => this.clearState());
      }
    });
  }

  loadUserOrders(silent = false): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const userId = this.authService.userId();
    if (!this.authService.token() || !userId) {
      this.clearState();
      return;
    }

    if (!silent) {
      this._isLoading.set(true);
    }

    this.http.get<Order[] | { data?: Order[] }>(`${environment.baseUrl}/v1/orders/user/${userId}`).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res?.data ?? []);
        const sorted = [...list].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        this._orders.set(sorted);
        this._hasLoaded.set(true);
        this._isLoading.set(false);
      },
      error: (err) => {
        this._isLoading.set(false);
        this._hasLoaded.set(true);
        this.toastr.error(err?.error?.message || 'Failed to load your orders.', 'Error');
      },
    });
  }

  createCashOrder(cartId: string, shippingAddress: ShippingAddress): Observable<CashOrderResponse> {
    return this.http.post<CashOrderResponse>(`${environment.baseUrl}/v1/orders/${cartId}`, {
      shippingAddress,
    });
  }

  createCheckoutSession(
    cartId: string,
    shippingAddress: ShippingAddress,
  ): Observable<CheckoutSessionResponse> {
    const origin = isPlatformBrowser(this.platformId) ? window.location.origin : '';
    return this.http.post<CheckoutSessionResponse>(
      `${environment.baseUrl}/v1/orders/checkout-session/${cartId}?url=${encodeURIComponent(origin)}`,
      { shippingAddress },
    );
  }

  clearState(): void {
    this._orders.set([]);
    this._isLoading.set(false);
    this._hasLoaded.set(false);
  }
}
