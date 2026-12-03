import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
})
export class ProductCard {
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);

  readonly product = input.required<Product>();
  readonly addToCart = output<Product>();
  readonly addToWishlist = output<Product>();

  readonly isInCart = computed(() => this.cartService.isInCart(this.product()._id));
  readonly isCartPending = computed(() => this.cartService.isPending(this.product()._id));
  readonly isInWishlist = computed(() => this.wishlistService.isInWishlist(this.product()._id));
  readonly isWishlistPending = computed(() => this.wishlistService.isPending(this.product()._id));

  onAddToCart(): void {
    this.cartService.addToCart(this.product());
    this.addToCart.emit(this.product());
  }

  onToggleWishlist(): void {
    this.wishlistService.toggleWishlist(this.product());
    this.addToWishlist.emit(this.product());
  }

  readonly discountPercentage = computed<number | null>(() => {
    const p = this.product();
    if (!p.priceAfterDiscount || p.priceAfterDiscount >= p.price || p.price <= 0) {
      return null;
    }
    return Math.round(((p.price - p.priceAfterDiscount) / p.price) * 100);
  });

  readonly starIcons = computed<string[]>(() => {
    const rating = Math.max(0, Math.min(5, this.product().ratingsAverage ?? 0));
    const full = Math.floor(rating);
    const hasHalf = rating - full >= 0.5;
    const empty = 5 - full - (hasHalf ? 1 : 0);
    return [
      ...Array(full).fill('fa-solid fa-star'),
      ...(hasHalf ? ['fa-solid fa-star-half-stroke'] : []),
      ...Array(empty).fill('fa-regular fa-star'),
    ];
  });
}
