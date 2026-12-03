import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { Order, OrdersService } from '../../../core/services/orders.service';
import { Loading } from '../../../shared/components/loading/loading';

@Component({
  selector: 'app-orders',
  imports: [DatePipe, DecimalPipe, RouterLink, Loading],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class Orders implements OnInit {
  private readonly ordersService = inject(OrdersService);
  private readonly cartService = inject(CartService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly orders = this.ordersService.orders;
  readonly isLoading = this.ordersService.isLoading;
  readonly hasLoaded = this.ordersService.hasLoaded;

  readonly expandedOrderIds = signal<Set<string>>(new Set());

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.ordersService.loadUserOrders(false);
    this.cartService.loadCart(true);
  }

  toggleOrderDetails(orderId: string): void {
    this.expandedOrderIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  }

  isExpanded(orderId: string): boolean {
    return this.expandedOrderIds().has(orderId);
  }

  getTotalItemsCount(order: Order): number {
    if (!order.cartItems?.length) return 0;
    return order.cartItems.reduce((sum, item) => sum + (item.count || 0), 0);
  }

  getOrderStatus(order: Order): { label: string; icon: string; badgeClass: string } {
    if (order.isDelivered) {
      return {
        label: 'Delivered',
        icon: 'fa-solid fa-circle-check',
        badgeClass: 'bg-green-100 text-green-700',
      };
    }

    if (order.isPaid) {
      return {
        label: 'On the Way',
        icon: 'fa-solid fa-truck',
        badgeClass: 'bg-blue-100 text-blue-700',
      };
    }

    return {
      label: 'Processing',
      icon: 'fa-solid fa-clock',
      badgeClass: 'bg-amber-100 text-amber-600',
    };
  }
}
