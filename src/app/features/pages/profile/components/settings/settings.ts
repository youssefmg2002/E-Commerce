import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../../../core/services/auth.service';

function passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const rePassword = control.get('rePassword')?.value;
  if (password && rePassword && password !== rePassword) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-settings',
  styleUrl: './settings.css',
  templateUrl: './settings.html',
})
export class Settings {
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toastr = inject(ToastrService);

  readonly currentUser = this.authService.currentUser;
  readonly userId = this.authService.userId;

  readonly isSavingProfile = signal(false);
  readonly isChangingPassword = signal(false);
  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  private readonly initialUser = this.currentUser();

  readonly profileForm = this.fb.nonNullable.group({
    name: [this.initialUser?.name ?? '', [Validators.required, Validators.minLength(2)]],
    email: [this.initialUser?.email ?? '', [Validators.required, Validators.email]],
    phone: [
      this.initialUser?.phone ?? '',
      [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)],
    ],
  });

  readonly passwordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rePassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  toggleCurrentPassword(): void {
    this.showCurrentPassword.update((v) => !v);
  }

  toggleNewPassword(): void {
    this.showNewPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  onSaveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    if (this.isSavingProfile()) return;

    const raw = this.profileForm.getRawValue();
    const payload = {
      name: raw.name.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim(),
    };

    this.isSavingProfile.set(true);

    this.authService.updateProfile(payload).subscribe({
      next: (res) => {
        this.authService.updateCurrentUser({
          name: res?.user?.name ?? payload.name,
          email: res?.user?.email ?? payload.email,
          phone: payload.phone,
          role: res?.user?.role ?? this.currentUser()?.role ?? 'user',
        });
        this.isSavingProfile.set(false);
        this.toastr.success('Profile updated successfully.', 'Settings');
      },
      error: (err) => {
        this.isSavingProfile.set(false);
        const msg =
          err?.error?.errors?.msg || err?.error?.message || 'Failed to update profile.';
        this.toastr.error(msg, 'Error');
      },
    });
  }

  onChangePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    if (this.isChangingPassword()) return;

    const payload = this.passwordForm.getRawValue();
    this.isChangingPassword.set(true);

    this.authService.changePassword(payload).subscribe({
      next: (res) => {
        if (res?.token) {
          this.authService.updateSessionToken(res.token, res.user);
        }
        this.passwordForm.reset({
          currentPassword: '',
          password: '',
          rePassword: '',
        });
        this.showCurrentPassword.set(false);
        this.showNewPassword.set(false);
        this.showConfirmPassword.set(false);
        this.isChangingPassword.set(false);
        this.toastr.success('Password changed successfully.', 'Settings');
      },
      error: (err) => {
        this.isChangingPassword.set(false);
        const msg =
          err?.error?.errors?.msg || err?.error?.message || 'Failed to change password.';
        this.toastr.error(msg, 'Error');
      },
    });
  }
}
