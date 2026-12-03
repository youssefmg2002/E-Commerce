import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CategoriesService } from '../../../../../core/services/categories.service';
import { Category } from '../../../../../core/models/product';
import { RouterLink } from '@angular/router';
import { SectionHeader } from '../../../../../shared/components/section-header/section-header';
import { CategoryCard } from '../../../../../shared/components/category-card/category-card';
import { Loading } from '../../../../../shared/components/loading/loading';

@Component({
  imports: [RouterLink, SectionHeader, CategoryCard, Loading],
  selector: 'app-home-categoreis',
  styleUrl: './home-categoreis.css',
  templateUrl: './home-categoreis.html',
})
export class HomeCategoreis implements OnInit {
  categoriesService = inject(CategoriesService)
  categoriesList = signal<Category[]>([])
  isLoading = signal(true);

  private readonly platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    // Fetch only in the browser so the loader shows while waiting for the API
    if (isPlatformBrowser(this.platformId)) {
      this.getAllCategories()
    }
  }

  getAllCategories() {
    this.categoriesService.getAllCategories().subscribe({
      next: (res) => {
        this.categoriesList.set(res.data!)
        this.isLoading.set(false)
      },
      error: (err) => {
        console.log(err)
        this.isLoading.set(false)
      }
    })
  }
}
