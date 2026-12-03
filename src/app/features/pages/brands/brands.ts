import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Brand } from '../../../core/models/product';
import { BrandsService } from '../../../core/services/brands.service';
import { Loading } from '../../../shared/components/loading/loading';

@Component({
  imports: [RouterLink, Loading],
  selector: 'app-brands',
  styleUrl: './brands.css',
  templateUrl: './brands.html',
})
export class Brands implements OnInit {
  private readonly brandsService = inject(BrandsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly brandsList = signal<Brand[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.getAllBrands();
    }
  }

  getAllBrands(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.brandsService
      .getAllBrands()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.brandsList.set(res?.data ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Failed to load brands. Please try again.');
          this.isLoading.set(false);
        },
      });
  }
}
