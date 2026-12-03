import { Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-send-reset-code',
  styleUrl: './send-reset-code.css',
  templateUrl: './send-reset-code.html',
})
export class SendResetCode {
  private readonly authService = inject(AuthService);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  readonly initialEmail = input<string>('');
  readonly codeSent = output<string>();

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly emailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  constructor() {
    effect(() => {
      const email = this.initialEmail();
      if (email && !this.emailForm.controls.email.value) {
        this.emailForm.controls.email.setValue(email);
      }
    });
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    const email = this.emailForm.controls.email.value.trim();
    this.isSubmitting.set(true);

    this.authService
      .forgotPassword({ email })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastr.success('Reset code sent to your email!');
          this.codeSent.emit(email);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const msg =
            err?.error?.message || 'Unable to send reset code. Please check your email address.';
          this.errorMessage.set(msg);
          this.toastr.error(msg);
        },
      });
  }
}
