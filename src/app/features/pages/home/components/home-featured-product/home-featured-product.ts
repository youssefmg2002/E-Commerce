import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ProductsService } from '../../../../../core/services/products.service';
import { Product } from '../../../../../core/models/product';
import { SectionHeader } from '../../../../../shared/components/section-header/section-header';
import { ProductCard } from '../../../../../shared/components/product-card/product-card';
import { Loading } from '../../../../../shared/components/loading/loading';

@Component({
  imports: [SectionHeader, ProductCard, Loading],
  selector: 'app-home-featured-product',
  styleUrl: './home-featured-product.css',
  templateUrl: './home-featured-product.html',
})
export class HomeFeaturedProduct implements OnInit {
  productService = inject(ProductsService);
  productsList = signal<Product[]>([]);
  isLoading = signal(true);

  private readonly platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    // Fetch only in the browser so the loader shows while waiting for the API
    if (isPlatformBrowser(this.platformId)) {
      this.getAllProducts();
    }
  }

  getAllProducts(): void {
    this.productService.getAllProducts().subscribe({
      next: (res) => {
        this.productsList.set(res.data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.log(err);
        this.isLoading.set(false);
      },
    });
  }
}
