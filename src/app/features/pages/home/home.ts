import { Component } from '@angular/core';
import { HomeBanners } from './components/home-banners/home-banners';
import { HomeCategoreis } from './components/home-categoreis/home-categoreis';
import { HomeContact } from './components/home-contact/home-contact';
import { HomeFeaturedProduct } from './components/home-featured-product/home-featured-product';
import { HomeSlider } from './components/home-slider/home-slider';

@Component({
  imports: [HomeSlider, HomeCategoreis, HomeBanners, HomeFeaturedProduct, HomeContact],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {}
