import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, merge, of, Subject, switchMap } from 'rxjs';
import { Category, Subcategory } from '../../../../../core/models/product';
import { CategoriesService } from '../../../../../core/services/categories.service';
import { Loading } from '../../../../../shared/components/loading/loading';

@Component({
  imports: [RouterLink, Loading],
  selector: 'app-subcategories',
  styleUrl: './subcategories.css',
  templateUrl: './subcategories.html',
})
export class Subcategories implements OnInit {
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly categoryId = input.required<string>();
  readonly initialCategory = input<Category | null>(null);

  readonly category = signal<Category | null>(null);
  readonly subcategoriesList = signal<Subcategory[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  private readonly categoryId$ = toObservable(this.categoryId);
  private readonly retry$ = new Subject<void>();

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    merge(
      this.categoryId$,
      this.retry$.pipe(map(() => this.categoryId())),
    )
      .pipe(
        switchMap((id) => {
          this.isLoading.set(true);
          this.errorMessage.set(null);

          const cached = this.initialCategory();
          const hasMatchingCategory = cached && cached._id === id;

          if (hasMatchingCategory) {
            this.category.set(cached);
          } else {
            this.category.set(null);
          }

          const categoryRequest$ = hasMatchingCategory
            ? of({ data: cached })
            : this.categoriesService.getSpecificCategory(id);

          return forkJoin({
            categoryRes: categoryRequest$,
            subcategoriesRes: this.categoriesService.getSubcategoriesByCategory(id),
          }).pipe(
            map(({ categoryRes, subcategoriesRes }) => ({
              ok: true as const,
              category: (categoryRes?.data ?? null) as Category | null,
              subcategories: (subcategoriesRes?.data ?? []) as Subcategory[],
            })),
            catchError(() =>
              of({
                ok: false as const,
                category: null,
                subcategories: [] as Subcategory[],
              }),
            ),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.ok) {
          this.category.set(result.category);
          this.subcategoriesList.set(result.subcategories);
        } else {
          this.errorMessage.set('Failed to load subcategories. Please try again.');
        }
        this.isLoading.set(false);
      });
  }

  retry(): void {
    this.retry$.next();
  }
}
