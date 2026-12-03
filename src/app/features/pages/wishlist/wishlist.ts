import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Loading } from '../../../shared/components/loading/loading';

@Component({
  imports: [RouterLink, DecimalPipe, Loading],
  selector: 'app-wishlist',
  styleUrl: './wishlist.css',
  templateUrl: './wishlist.html',
})
export class Wishlist implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly items = this.wishlistService.items;
  readonly isLoading = this.wishlistService.isLoading;
  readonly hasLoaded = this.wishlistService.hasLoaded;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.wishlistService.loadWishlist(this.hasLoaded());
    this.cartService.loadCart(this.cartService.hasLoaded());
  }

  removeItem(item: Product): void {
    this.wishlistService.removeFromWishlist(item);
  }

  isRemoving(productId: string): boolean {
    return this.wishlistService.isPending(productId);
  }

  isInCart(productId: string): boolean {
    return this.cartService.isInCart(productId);
  }

  isAddingToCart(productId: string): boolean {
    return this.cartService.isPending(productId);
  }

  addToCart(item: Product): void {
    this.cartService.addToCart(item);
  }
}
