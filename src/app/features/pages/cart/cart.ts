import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { CartItem, CartService } from '../../../core/services/cart.service';
import { Loading } from '../../../shared/components/loading/loading';

@Component({
  imports: [RouterLink, DecimalPipe, FormsModule, Loading],
  selector: 'app-cart',
  styleUrl: './cart.css',
  templateUrl: './cart.html',
})
export class Cart implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly items = this.cartService.items;
  readonly numOfCartItems = this.cartService.numOfCartItems;
  readonly totalCartPrice = this.cartService.totalCartPrice;
  readonly isLoading = this.cartService.isLoading;
  readonly hasLoaded = this.cartService.hasLoaded;
  readonly isClearing = this.cartService.isClearing;

  readonly freeShippingThreshold = 500;
  readonly qualifiesForFreeShipping = computed(
    () => this.totalCartPrice() >= this.freeShippingThreshold,
  );
  readonly amountToFreeShipping = computed(() =>
    Math.max(0, this.freeShippingThreshold - this.totalCartPrice()),
  );
  readonly freeShippingProgress = computed(() =>
    Math.min(100, Math.round((this.totalCartPrice() / this.freeShippingThreshold) * 100)),
  );
  readonly shippingCost = computed(() =>
    this.totalCartPrice() === 0 || this.qualifiesForFreeShipping() ? 0 : 50,
  );
  readonly grandTotal = computed(() => this.totalCartPrice() + this.shippingCost());

  readonly showPromoInput = signal(false);
  readonly promoCode = signal('');

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.cartService.loadCart(this.hasLoaded());
  }

  incrementQuantity(item: CartItem): void {
    const productId = item.product?._id;
    if (!productId || item.count >= item.product.quantity) return;
    this.cartService.updateItemQuantity(productId, item.count + 1);
  }

  decrementQuantity(item: CartItem): void {
    const productId = item.product?._id;
    if (!productId || item.count <= 1) return;
    this.cartService.updateItemQuantity(productId, item.count - 1);
  }

  removeItem(item: CartItem): void {
    const productId = item.product?._id;
    if (!productId) return;
    this.cartService.removeItem(productId, item.product.title);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }

  isUpdating(productId: string): boolean {
    return this.cartService.isPending(productId);
  }

  getSku(productId: string): string {
    return productId ? productId.slice(-6).toUpperCase() : 'N/A';
  }

  togglePromoInput(): void {
    this.showPromoInput.update((show) => !show);
  }

  applyPromoCode(): void {
    const code = this.promoCode().trim();
    if (!code) {
      this.toastr.warning('Please enter a promo code first.', 'Promo Code');
      return;
    }
    this.toastr.info(`Promo code "${code}" is invalid or expired.`, 'Promo Code');
  }
}
