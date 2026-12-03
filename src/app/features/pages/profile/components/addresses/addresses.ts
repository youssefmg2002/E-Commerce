import { isPlatformBrowser } from '@angular/common';
import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Address, AddressesService } from '../../../../../core/services/addresses.service';
import { Loading } from '../../../../../shared/components/loading/loading';

@Component({
  imports: [ReactiveFormsModule, Loading],
  selector: 'app-addresses',
  styleUrl: './addresses.css',
  templateUrl: './addresses.html',
  host: {
    '(document:keydown.escape)': 'closeModal()',
  },
})
export class Addresses implements OnInit {
  private readonly addressesService = inject(AddressesService);
  private readonly fb = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);

  readonly addresses = this.addressesService.addresses;
  readonly isLoading = this.addressesService.isLoading;
  readonly hasLoaded = this.addressesService.hasLoaded;
  readonly isSubmitting = this.addressesService.isSubmitting;

  readonly isModalOpen = signal(false);
  readonly editingAddressId = signal<string | null>(null);

  readonly addressForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    details: ['', [Validators.required, Validators.minLength(5)]],
    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.addressesService.loadAddresses(this.hasLoaded());
  }

  openAddModal(): void {
    this.editingAddressId.set(null);
    this.addressForm.reset({ name: '', details: '', phone: '', city: '' });
    this.isModalOpen.set(true);
  }

  openEditModal(address: Address): void {
    this.editingAddressId.set(address._id);
    this.addressForm.reset({
      name: address.name,
      details: address.details,
      phone: address.phone,
      city: address.city,
    });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSubmitting()) return;
    this.isModalOpen.set(false);
    this.editingAddressId.set(null);
  }

  onSubmit(): void {
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    const raw = this.addressForm.getRawValue();
    const payload = {
      name: raw.name.trim(),
      details: raw.details.trim(),
      phone: raw.phone.trim(),
      city: raw.city.trim(),
    };

    const editId = this.editingAddressId();
    if (editId) {
      this.addressesService.updateAddress(editId, payload, () => this.closeModal());
    } else {
      this.addressesService.addAddress(payload, () => this.closeModal());
    }
  }

  deleteAddress(address: Address): void {
    this.addressesService.deleteAddress(address._id);
  }

  isDeleting(addressId: string): boolean {
    return this.addressesService.isDeleting(addressId);
  }
}
