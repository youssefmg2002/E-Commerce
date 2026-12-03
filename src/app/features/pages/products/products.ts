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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Brand, Category, Product, Subcategory } from '../../../core/models/product';
import { BrandsService } from '../../../core/services/brands.service';
import { CategoriesService } from '../../../core/services/categories.service';
import { ProductsService } from '../../../core/services/products.service';
import { Loading } from '../../../shared/components/loading/loading';
import { ProductCard } from '../../../shared/components/product-card/product-card';

@Component({
  imports: [RouterLink, ProductCard, Loading],
  selector: 'app-products',
  styleUrl: './products.css',
  templateUrl: './products.html',
})
export class Products implements OnInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly brandsService = inject(BrandsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly productsList = signal<Product[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly activeCategoryId = signal<string | null>(null);
  readonly activeSubcategoryId = signal<string | null>(null);
  readonly activeBrandId = signal<string | null>(null);
  readonly searchQuery = signal<string>('');

  readonly activeCategory = signal<Category | null>(null);
  readonly activeSubcategory = signal<Subcategory | null>(null);
  readonly activeBrand = signal<Brand | null>(null);

  readonly hasActiveFilter = computed(() =>
    Boolean(
      this.activeCategoryId() ||
        this.activeSubcategoryId() ||
        this.activeBrandId() ||
        this.searchQuery(),
    ),
  );

  readonly isCategoryOrSubcategoryFilter = computed(() =>
    Boolean(this.activeCategoryId() || this.activeSubcategoryId()),
  );

  readonly isBrandOnlyFilter = computed(() =>
    Boolean(this.activeBrandId() && !this.activeCategoryId() && !this.activeSubcategoryId()),
  );

  readonly filteredProducts = computed<Product[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.productsList();
    if (!query) return list;

    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(query) ||
        p.category?.name?.toLowerCase().includes(query) ||
        p.brand?.name?.toLowerCase().includes(query),
    );
  });

  readonly activeSubcategoryName = computed<string>(() => {
    const fetched = this.activeSubcategory()?.name;
    if (fetched) return fetched;
    const subId = this.activeSubcategoryId();
    const first = this.productsList()[0];
    return first?.subcategory?.find((s) => s._id === subId)?.name ?? 'Subcategory';
  });

  readonly activeCategoryName = computed<string>(() => {
    const fetched = this.activeCategory()?.name;
    if (fetched) return fetched;
    return this.productsList()[0]?.category?.name ?? 'Category';
  });

  readonly activeCategoryImage = computed<string | null>(() => {
    if (!this.activeCategoryId() || this.activeSubcategoryId()) return null;
    return this.activeCategory()?.image ?? this.productsList()[0]?.category?.image ?? null;
  });

  readonly activeBrandName = computed<string>(() => {
    const fetched = this.activeBrand()?.name;
    if (fetched) return fetched;
    return this.productsList()[0]?.brand?.name ?? 'Brand';
  });

  readonly activeBrandImage = computed<string | null>(() => {
    if (!this.isBrandOnlyFilter()) return null;
    return this.activeBrand()?.image ?? this.productsList()[0]?.brand?.image ?? null;
  });

  readonly heroIcon = computed<string>(() => {
    if (this.activeSubcategoryId()) return 'fa-folder-open';
    if (this.activeCategoryId()) return 'fa-layer-group';
    if (this.activeBrandId()) return 'fa-tags';
    return 'fa-box-open';
  });

  readonly pageTitle = computed<string>(() => {
    if (this.searchQuery()) return 'Search Results';
    if (this.activeSubcategoryId()) return this.activeSubcategoryName();
    if (this.activeCategoryId()) return this.activeCategoryName();
    if (this.activeBrandId()) return this.activeBrandName();
    return 'All Products';
  });

  readonly pageSubtitle = computed<string>(() => {
    const search = this.searchQuery();
    if (search) return `Showing results for "${search}"`;
    if (this.activeSubcategoryId()) return `Browse ${this.activeSubcategoryName()} products`;
    if (this.activeCategoryId()) return `Browse products in ${this.activeCategoryName()}`;
    if (this.activeBrandId()) return `Shop ${this.activeBrandName()} products`;
    return 'Explore our complete product collection';
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.route.queryParamMap
      .pipe(
        switchMap((params) => {
          const category = params.get('category');
          const subcategory = params.get('subcategory');
          const brand = params.get('brand');
          const search = params.get('search')?.trim() ?? '';

          this.activeCategoryId.set(category);
          this.activeSubcategoryId.set(subcategory);
          this.activeBrandId.set(brand);
          this.searchQuery.set(search);
          this.activeCategory.set(null);
          this.activeSubcategory.set(null);
          this.activeBrand.set(null);
          this.isLoading.set(true);
          this.errorMessage.set(null);

          const apiParams: Record<string, string> = {};
          if (category) apiParams['category[in]'] = category;
          if (subcategory) apiParams['subcategory[in]'] = subcategory;
          if (brand) apiParams['brand'] = brand;

          const products$ = this.productsService
            .getAllProducts(Object.keys(apiParams).length ? apiParams : undefined)
            .pipe(
              map((res) => ({ ok: true as const, data: (res?.data ?? []) as Product[] })),
              catchError(() => of({ ok: false as const, data: [] as Product[] })),
            );

          const subcategory$ = subcategory
            ? this.categoriesService.getSpecificSubcategory(subcategory).pipe(
                map((res) => (res?.data ?? null) as Subcategory | null),
                catchError(() => of(null)),
              )
            : of(null);

          const category$ = category
            ? this.categoriesService.getSpecificCategory(category).pipe(
                map((res) => (res?.data ?? null) as Category | null),
                catchError(() => of(null)),
              )
            : of(null);

          const brand$ = brand
            ? this.brandsService.getSpecificBrand(brand).pipe(
                map((res) => (res?.data ?? null) as Brand | null),
                catchError(() => of(null)),
              )
            : of(null);

          return forkJoin({
            products: products$,
            subcategory: subcategory$,
            category: category$,
            brand: brand$,
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ products, subcategory, category, brand }) => {
        this.activeSubcategory.set(subcategory);
        this.activeCategory.set(category);
        this.activeBrand.set(brand);

        if (products.ok) {
          this.productsList.set(products.data);
        } else {
          this.productsList.set([]);
          this.errorMessage.set('Failed to load products. Please try again.');
        }

        this.isLoading.set(false);
      });
  }

  removeFilter(key: 'category' | 'subcategory' | 'brand' | 'search'): void {
    this.router.navigate(['/products'], {
      queryParams: { [key]: null },
      queryParamsHandling: 'merge',
    });
  }
}
