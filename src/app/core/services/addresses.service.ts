import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { effect, inject, Injectable, PLATFORM_ID, signal, untracked } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export interface Address {
  _id: string;
  name: string;
  details: string;
  phone: string;
  city: string;
}

export interface AddressPayload {
  name: string;
  details: string;
  phone: string;
  city: string;
}

export interface AddressesResponse {
  status: string;
  message?: string;
  results?: number;
  data: Address[];
}

@Injectable({
  providedIn: 'root',
})
export class AddressesService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly _addresses = signal<Address[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _hasLoaded = signal(false);
  private readonly _isSubmitting = signal(false);
  private readonly _deletingIds = signal<Set<string>>(new Set());

  readonly addresses = this._addresses.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly hasLoaded = this._hasLoaded.asReadonly();
  readonly isSubmitting = this._isSubmitting.asReadonly();
  readonly deletingIds = this._deletingIds.asReadonly();

  constructor() {
    effect(() => {
      const token = this.authService.token();
      if (!isPlatformBrowser(this.platformId)) return;

      if (!token) {
        untracked(() => this.clearState());
      }
    });
  }

  loadAddresses(silent = false): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (!this.authService.token()) {
      this.clearState();
      return;
    }

    if (!silent) {
      this._isLoading.set(true);
    }

    this.http.get<AddressesResponse>(`${environment.baseUrl}/v1/addresses`).subscribe({
      next: (res) => {
        this._addresses.set(res?.data ?? []);
        this._hasLoaded.set(true);
        this._isLoading.set(false);
      },
      error: (err) => {
        this._isLoading.set(false);
        this.toastr.error(err?.error?.message || 'Failed to load saved addresses.', 'Error');
      },
    });
  }

  addAddress(payload: AddressPayload, onSuccess?: () => void): void {
    if (!this.authService.token() || this._isSubmitting()) return;

    this._isSubmitting.set(true);

    this.http.post<AddressesResponse>(`${environment.baseUrl}/v1/addresses`, payload).subscribe({
      next: (res) => {
        this._addresses.set(res?.data ?? []);
        this._hasLoaded.set(true);
        this._isSubmitting.set(false);
        this.toastr.success('Address added successfully.', 'Addresses');
        onSuccess?.();
      },
      error: (err) => {
        this._isSubmitting.set(false);
        this.toastr.error(err?.error?.message || 'Failed to add address.', 'Error');
      },
    });
  }

  updateAddress(oldId: string, payload: AddressPayload, onSuccess?: () => void): void {
    if (!this.authService.token() || this._isSubmitting()) return;

    this._isSubmitting.set(true);

    this.http.post<AddressesResponse>(`${environment.baseUrl}/v1/addresses`, payload).subscribe({
      next: () => {
        this.http
          .delete<AddressesResponse>(`${environment.baseUrl}/v1/addresses/${oldId}`)
          .subscribe({
            next: (delRes) => {
              this._addresses.set(delRes?.data ?? []);
              this._hasLoaded.set(true);
              this._isSubmitting.set(false);
              this.toastr.success('Address updated successfully.', 'Addresses');
              onSuccess?.();
            },
            error: () => {
              this.loadAddresses(true);
              this._isSubmitting.set(false);
              this.toastr.info(
                'New address saved, but could not remove the previous entry.',
                'Addresses',
              );
              onSuccess?.();
            },
          });
      },
      error: (err) => {
        this._isSubmitting.set(false);
        this.toastr.error(err?.error?.message || 'Failed to update address.', 'Error');
      },
    });
  }

  deleteAddress(addressId: string): void {
    if (!this.authService.token() || this.isDeleting(addressId)) return;

    this.setDeleting(addressId, true);

    this.http
      .delete<AddressesResponse>(`${environment.baseUrl}/v1/addresses/${addressId}`)
      .subscribe({
        next: (res) => {
          if (Array.isArray(res?.data)) {
            this._addresses.set(res.data);
          } else {
            this._addresses.update((list) => list.filter((addr) => addr._id !== addressId));
          }
          this.setDeleting(addressId, false);
          this.toastr.info('Address removed successfully.', 'Addresses');
        },
        error: (err) => {
          this.setDeleting(addressId, false);
          this.toastr.error(err?.error?.message || 'Failed to remove address.', 'Error');
        },
      });
  }

  isDeleting(addressId: string): boolean {
    return this._deletingIds().has(addressId);
  }

  clearState(): void {
    this._addresses.set([]);
    this._isLoading.set(false);
    this._hasLoaded.set(false);
    this._isSubmitting.set(false);
    this._deletingIds.set(new Set());
  }

  private setDeleting(addressId: string, deleting: boolean): void {
    this._deletingIds.update((prev) => {
      const next = new Set(prev);
      if (deleting) {
        next.add(addressId);
      } else {
        next.delete(addressId);
      }
      return next;
    });
  }
}
