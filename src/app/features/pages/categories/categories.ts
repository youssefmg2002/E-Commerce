import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Category } from '../../../core/models/product';
import { CategoriesService } from '../../../core/services/categories.service';
import { Loading } from '../../../shared/components/loading/loading';
import { Subcategories } from './components/subcategories/subcategories';

@Component({
  imports: [RouterLink, Loading, Subcategories],
  selector: 'app-categories',
  styleUrl: './categories.css',
  templateUrl: './categories.html',
})
export class Categories implements OnInit {
  private readonly categoriesService = inject(CategoriesService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly categoriesList = signal<Category[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedCategoryId = signal<string | null>(null);

  readonly selectedCategory = computed<Category | null>(() => {
    const id = this.selectedCategoryId();
    if (!id) return null;
    return this.categoriesList().find((c) => c._id === id) ?? null;
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      this.selectedCategoryId.set(id);

      if (!id && isPlatformBrowser(this.platformId) && this.categoriesList().length === 0) {
        this.getAllCategories();
      }
    });
  }

  getAllCategories(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.categoriesService
      .getAllCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.categoriesList.set(res?.data ?? []);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Failed to load categories. Please try again.');
          this.isLoading.set(false);
        },
      });
  }
}
