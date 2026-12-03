import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Address, AddressesService } from '../../../core/services/addresses.service';
import { CartService } from '../../../core/services/cart.service';
import { OrdersService, ShippingAddress } from '../../../core/services/orders.service';
import { Loading } from '../../../shared/components/loading/loading';

@Component({
  selector: 'app-checkout',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, Loading],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout implements OnInit {
  readonly cartService = inject(CartService);
  readonly addressesService = inject(AddressesService);
  private readonly ordersService = inject(OrdersService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly freeShippingThreshold = 500;
  readonly standardShippingFee = 50;

  readonly selectedAddressId = signal<string | null>(null);
  readonly paymentMethod = signal<'cash' | 'card'>('cash');
  readonly isSubmitting = signal(false);

  readonly cartItems = this.cartService.items;
  readonly savedAddresses = this.addressesService.addresses;
  readonly totalItemsCount = computed(() =>
    this.cartItems().reduce((sum, item) => sum + item.count, 0),
  );
  readonly subtotal = this.cartService.totalCartPrice;
  readonly shippingCost = computed(() =>
    this.subtotal() >= this.freeShippingThreshold || this.subtotal() === 0
      ? 0
      : this.standardShippingFee,
  );
  readonly grandTotal = computed(() => this.subtotal() + this.shippingCost());

  readonly shippingForm = this.fb.nonNullable.group({
    city: ['', [Validators.required, Validators.minLength(2)]],
    details: ['', [Validators.required, Validators.minLength(5)]],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.cartService.loadCart(this.cartService.hasLoaded());
    this.addressesService.loadAddresses(this.addressesService.hasLoaded());
  }

  selectSavedAddress(address: Address): void {
    this.selectedAddressId.set(address._id);
    this.shippingForm.patchValue({
      city: address.city,
      details: address.details,
      phone: address.phone,
    });
    this.shippingForm.markAsPristine();
    this.shippingForm.markAsUntouched();
  }

  useDifferentAddress(): void {
    this.selectedAddressId.set(null);
    this.shippingForm.reset({
      city: '',
      details: '',
      phone: '',
    });
  }

  selectPaymentMethod(method: 'cash' | 'card'): void {
    this.paymentMethod.set(method);
  }

  isFieldInvalid(field: 'city' | 'details' | 'phone'): boolean {
    const ctrl = this.shippingForm.controls[field];
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.isSubmitting()) return;

    if (this.shippingForm.invalid) {
      this.shippingForm.markAllAsTouched();
      this.toastr.warning('Please fill in all required shipping details.', 'Validation');
      return;
    }

    const cartId = this.cartService.cartId();
    if (!cartId || this.cartItems().length === 0) {
      this.toastr.error('Your cart is empty.', 'Cart');
      this.router.navigate(['/cart']);
      return;
    }

    const raw = this.shippingForm.getRawValue();
    const shippingAddress: ShippingAddress = {
      city: raw.city.trim(),
      details: raw.details.trim(),
      phone: raw.phone.trim(),
    };

    this.isSubmitting.set(true);

    if (this.paymentMethod() === 'cash') {
      this.ordersService.createCashOrder(cartId, shippingAddress).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.cartService.clearState();
          this.cartService.loadCart(true);
          this.toastr.success('Your order has been placed successfully!', 'Order Confirmed');
          this.router.navigate(['/orders']);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.toastr.error(
            err?.error?.message || 'Failed to place order. Please try again.',
            'Checkout Error',
          );
        },
      });
    } else {
      this.ordersService.createCheckoutSession(cartId, shippingAddress).subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res?.session?.url && isPlatformBrowser(this.platformId)) {
            window.open(res.session.url, '_blank');
            this.toastr.info('Opening secure Stripe payment page...', 'Online Payment');
            this.router.navigate(['/orders']);
          } else {
            this.toastr.error('Could not initialize payment session.', 'Payment Error');
          }
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.toastr.error(
            err?.error?.message || 'Failed to start online payment. Please try again.',
            'Payment Error',
          );
        },
      });
    }
  }
}
