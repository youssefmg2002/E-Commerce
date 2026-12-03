import { afterNextRender, Component, ElementRef, OnDestroy, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import Swiper from 'swiper';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';

interface Slide {
  title: string;
  subtitle: string;
  image: string;
  primaryBtn: { label: string; link: string };
  secondaryBtn: { label: string; link: string };
}

interface Feature {
  icon: string;
  title: string;
  description: string;
  colorClasses: string;
}

@Component({
  imports: [RouterLink],
  selector: 'app-home-slider',
  styleUrl: './home-slider.css',
  templateUrl: './home-slider.html',
})
export class HomeSlider implements OnDestroy {
  private readonly swiperEl = viewChild.required<ElementRef<HTMLElement>>('swiperEl');
  private readonly prevEl = viewChild.required<ElementRef<HTMLElement>>('prevEl');
  private readonly nextEl = viewChild.required<ElementRef<HTMLElement>>('nextEl');
  private readonly paginationEl = viewChild.required<ElementRef<HTMLElement>>('paginationEl');
  private swiper?: Swiper;

  readonly slides: Slide[] = [
    {
      title: 'Fresh Products Delivered to your Door',
      subtitle: 'Get 20% off your first order',
      image: '/images/home-slider.png',
      primaryBtn: { label: 'Shop Now', link: '/products' },
      secondaryBtn: { label: 'View Deals', link: '/products' },
    },
    {
      title: 'Premium Quality Guaranteed',
      subtitle: 'Fresh from farm to your table',
      image: '/images/home-slider.png',
      primaryBtn: { label: 'Shop Now', link: '/products' },
      secondaryBtn: { label: 'Learn More', link: '/categories' },
    },
    {
      title: 'Fast & Free Delivery',
      subtitle: 'Same day delivery available',
      image: '/images/home-slider.png',
      primaryBtn: { label: 'Order Now', link: '/products' },
      secondaryBtn: { label: 'Delivery Info', link: '/brands' },
    },
  ];

  readonly features: Feature[] = [
    {
      icon: 'fa-solid fa-truck',
      title: 'Free Shipping',
      description: 'On orders over 500 EGP',
      colorClasses: 'bg-blue-50 text-blue-500',
    },
    {
      icon: 'fa-solid fa-shield-halved',
      title: 'Secure Payment',
      description: '100% secure transactions',
      colorClasses: 'bg-emerald-50 text-emerald-500',
    },
    {
      icon: 'fa-solid fa-arrow-rotate-left',
      title: 'Easy Returns',
      description: '14-day return policy',
      colorClasses: 'bg-orange-50 text-orange-500',
    },
    {
      icon: 'fa-solid fa-headset',
      title: '24/7 Support',
      description: 'Dedicated support team',
      colorClasses: 'bg-purple-50 text-purple-500',
    },
  ];

  constructor() {
    // Swiper touches the DOM, so initialize it only in the browser
    afterNextRender(() => {
      this.swiper = new Swiper(this.swiperEl().nativeElement, {
        modules: [Navigation, Pagination, Autoplay],
        loop: true,
        speed: 700,
        autoplay: { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true },
        navigation: {
          prevEl: this.prevEl().nativeElement,
          nextEl: this.nextEl().nativeElement,
        },
        pagination: { el: this.paginationEl().nativeElement, clickable: true },
      });
    });
  }

  ngOnDestroy(): void {
    this.swiper?.destroy(true, true);
  }
}
