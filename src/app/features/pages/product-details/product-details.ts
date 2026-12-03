import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import Swiper from 'swiper';
import { Navigation } from 'swiper/modules';
import { Product } from '../../../core/models/product';
import { CartService } from '../../../core/services/cart.service';
import { ProductsService } from '../../../core/services/products.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Loading } from '../../../shared/components/loading/loading';
import { ProductCard } from '../../../shared/components/product-card/product-card';

type ProductTab = 'details' | 'reviews' | 'shipping';

@Component({
  imports: [RouterLink, DecimalPipe, Loading, ProductCard],
  selector: 'app-product-details',
  styleUrl: './product-details.css',
  templateUrl: './product-details.html',
})
export class ProductDetails implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsService = inject(ProductsService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly similarSwiperEl = viewChild<ElementRef<HTMLElement>>('similarSwiperEl');
  private readonly similarPrevEl = viewChild<ElementRef<HTMLElement>>('similarPrevEl');
  private readonly similarNextEl = viewChild<ElementRef<HTMLElement>>('similarNextEl');
  private similarSwiper?: Swiper;
  private swiperInitTimer?: ReturnType<typeof setTimeout>;

  readonly product = signal<Product | null>(null);
  readonly similarProducts = signal<Product[]>([]);
  readonly isLoading = signal(true);
  readonly isLoadingSimilar = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly activeImageIndex = signal(0);
  readonly quantity = signal(1);
  readonly activeTab = signal<ProductTab>('details');
  readonly isInCart = computed(() => {
    const p = this.product();
    return p ? this.cartService.isInCart(p._id) : false;
  });
  readonly isCartPending = computed(() => {
    const p = this.product();
    return p ? this.cartService.isPending(p._id) : false;
  });
  readonly isWishlisted = computed(() => {
    const p = this.product();
    return p ? this.wishlistService.isInWishlist(p._id) : false;
  });
  readonly isWishlistPending = computed(() => {
    const p = this.product();
    return p ? this.wishlistService.isPending(p._id) : false;
  });

  readonly galleryImages = computed<string[]>(() => {
    const p = this.product();
    if (!p) return [];
    const imgs = p.images?.filter(Boolean) ?? [];
    if (imgs.length > 0) return imgs;
    return p.imageCover ? [p.imageCover] : [];
  });

  readonly activeImage = computed<string>(() => {
    const imgs = this.galleryImages();
    const idx = this.activeImageIndex();
    return imgs[idx] ?? imgs[0] ?? this.product()?.imageCover ?? '';
  });

  readonly unitPrice = computed<number>(() => {
    const p = this.product();
    if (!p) return 0;
    if (p.priceAfterDiscount && p.priceAfterDiscount < p.price) {
      return p.priceAfterDiscount;
    }
    return p.price;
  });

  readonly discountPercentage = computed<number | null>(() => {
    const p = this.product();
    if (!p || !p.priceAfterDiscount || p.priceAfterDiscount >= p.price || p.price <= 0) {
      return null;
    }
    return Math.round(((p.price - p.priceAfterDiscount) / p.price) * 100);
  });

  readonly totalPrice = computed<number>(() => this.unitPrice() * this.quantity());

  readonly starIcons = computed<string[]>(() => {
    const rating = Math.max(0, Math.min(5, this.product()?.ratingsAverage ?? 0));
    const full = Math.floor(rating);
    const hasHalf = rating - full >= 0.5;
    const empty = 5 - full - (hasHalf ? 1 : 0);
    return [
      ...Array(full).fill('fa-solid fa-star'),
      ...(hasHalf ? ['fa-solid fa-star-half-stroke'] : []),
      ...Array(empty).fill('fa-regular fa-star'),
    ];
  });

  readonly ratingBreakdown = computed<{ stars: number; percentage: number }[]>(() => {
    const avg = Math.round(this.product()?.ratingsAverage ?? 0);
    return [5, 4, 3, 2, 1].map((stars) => {
      const diff = Math.abs(stars - avg);
      const percentage = diff === 0 ? 60 : diff === 1 ? 25 : 5;
      return { stars, percentage };
    });
  });

  constructor() {
    effect(() => {
      const products = this.similarProducts();
      const swiperContainer = this.similarSwiperEl()?.nativeElement;
      const prevButton = this.similarPrevEl()?.nativeElement;
      const nextButton = this.similarNextEl()?.nativeElement;

      if (!isPlatformBrowser(this.platformId)) return;

      this.destroySimilarSwiper();

      if (products.length > 0 && swiperContainer && prevButton && nextButton) {
        this.swiperInitTimer = setTimeout(() => {
          this.similarSwiper = new Swiper(swiperContainer, {
            modules: [Navigation],
            spaceBetween: 16,
            slidesPerView: 1,
            navigation: {
              prevEl: prevButton,
              nextEl: nextButton,
            },
            breakpoints: {
              480: { slidesPerView: 2, spaceBetween: 16 },
              768: { slidesPerView: 3, spaceBetween: 16 },
              1024: { slidesPerView: 4, spaceBetween: 16 },
              1280: { slidesPerView: 5, spaceBetween: 16 },
            },
          });
        });
      }
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.loadProduct(id);
      } else {
        this.isLoading.set(false);
        this.errorMessage.set('Product not found.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroySimilarSwiper();
  }

  private destroySimilarSwiper(): void {
    if (this.swiperInitTimer) {
      clearTimeout(this.swiperInitTimer);
      this.swiperInitTimer = undefined;
    }
    this.similarSwiper?.destroy(true, true);
    this.similarSwiper = undefined;
  }

  private loadProduct(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.product.set(null);
    this.similarProducts.set([]);
    this.activeImageIndex.set(0);
    this.quantity.set(1);
    this.activeTab.set('details');

    this.productsService
      .getSpecificProduct(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const item: Product | undefined = res?.data;
          if (!item) {
            this.errorMessage.set('Product not found.');
            this.isLoading.set(false);
            return;
          }
          this.product.set(item);
          this.isLoading.set(false);

          if (item.category?._id) {
            this.loadSimilarProducts(item.category._id, item._id);
          }
        },
        error: () => {
          this.errorMessage.set('Failed to load product details. Please try again.');
          this.isLoading.set(false);
        },
      });
  }

  private loadSimilarProducts(categoryId: string, currentProductId: string): void {
    this.isLoadingSimilar.set(true);
    this.productsService
      .getProductsByCategory(categoryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const list: Product[] = res?.data ?? [];
          this.similarProducts.set(list.filter((p) => p._id !== currentProductId));
          this.isLoadingSimilar.set(false);
        },
        error: () => {
          this.similarProducts.set([]);
          this.isLoadingSimilar.set(false);
        },
      });
  }

  selectImage(index: number): void {
    this.activeImageIndex.set(index);
  }

  prevImage(): void {
    const total = this.galleryImages().length;
    if (total <= 1) return;
    this.activeImageIndex.update((i) => (i - 1 + total) % total);
  }

  nextImage(): void {
    const total = this.galleryImages().length;
    if (total <= 1) return;
    this.activeImageIndex.update((i) => (i + 1) % total);
  }

  decreaseQuantity(): void {
    this.quantity.update((q) => Math.max(1, q - 1));
  }

  increaseQuantity(): void {
    const max = this.product()?.quantity ?? 1;
    this.quantity.update((q) => Math.min(max, q + 1));
  }

  onQuantityInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const max = Math.max(1, this.product()?.quantity ?? 1);
    const parsed = Number.parseInt(input.value, 10);
    const clamped = Number.isNaN(parsed) ? 1 : Math.max(1, Math.min(max, parsed));
    this.quantity.set(clamped);
    input.value = String(clamped);
  }

  setActiveTab(tab: ProductTab): void {
    this.activeTab.set(tab);
  }

  onAddToCart(): void {
    const p = this.product();
    if (!p) return;
    this.cartService.addToCart(p, this.quantity());
  }

  onBuyNow(): void {
    const p = this.product();
    if (!p) return;
    this.cartService.addToCart(p, this.quantity(), () => {
      this.router.navigate(['/cart']);
    });
  }

  toggleWishlist(): void {
    const p = this.product();
    if (!p) return;
    this.wishlistService.toggleWishlist(p);
  }

  shareProduct(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => this.toastr.success('Product link copied to clipboard.', 'Shared'),
        () => this.toastr.info(url, 'Product Link'),
      );
    } else {
      this.toastr.info(url, 'Product Link');
    }
  }

  onWriteReview(): void {
    this.toastr.info('Please sign in to write a review.', 'Write a Review');
  }
}
