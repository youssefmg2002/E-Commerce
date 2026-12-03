import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-verify-reset-code',
  styleUrl: './verify-reset-code.css',
  templateUrl: './verify-reset-code.html',
})
export class VerifyResetCode {
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  readonly email = input.required<string>();
  readonly codeVerified = output<void>();
  readonly changeEmail = output<void>();

  readonly isSubmitting = signal(false);
  readonly isResending = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly codeForm = new FormGroup({
    resetCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{4,6}$/)],
    }),
  });

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.codeForm.invalid) {
      this.codeForm.markAllAsTouched();
      return;
    }

    const resetCode = this.codeForm.controls.resetCode.value.trim();
    this.isSubmitting.set(true);

    this.authService
      .verifyResetCode({ resetCode })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastr.success('Code verified!');
          this.codeVerified.emit();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const msg = err?.error?.message || 'Invalid or expired verification code.';
          this.errorMessage.set(msg);
          this.toastr.error(msg);
        },
      });
  }

  resendCode(): void {
    const email = this.email();
    if (!email || this.isResending()) return;

    this.errorMessage.set(null);
    this.isResending.set(true);

    this.authService
      .forgotPassword({ email })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isResending.set(false);
          this.toastr.success('Reset code sent to your email!');
        },
        error: (err) => {
          this.isResending.set(false);
          const msg = err?.error?.message || 'Failed to resend code. Please try again.';
          this.errorMessage.set(msg);
          this.toastr.error(msg);
        },
      });
  }

  onChangeEmail(): void {
    this.changeEmail.emit();
  }
}
