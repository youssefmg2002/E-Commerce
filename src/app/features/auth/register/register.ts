import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';

interface PasswordStrength {
  label: string;
  percent: number;
  barClass: string;
  textClass: string;
}

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,}$/;

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const rePassword = control.get('rePassword')?.value;
  if (!rePassword) return null;
  return password === rePassword ? null : { passwordMismatch: true };
}

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly passwordValue = signal('');

  readonly benefits = [
    {
      icon: 'fa-solid fa-star',
      title: 'Premium Quality',
      description: 'Premium quality products sourced from trusted suppliers.',
    },
    {
      icon: 'fa-solid fa-truck-fast',
      title: 'Fast Delivery',
      description: 'Same-day delivery available in most areas',
    },
    {
      icon: 'fa-solid fa-shield-halved',
      title: 'Secure Shopping',
      description: 'Your data and payments are completely secure',
    },
  ];

  readonly registerForm = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(3), Validators.maxLength(30)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(6),
          Validators.pattern(PASSWORD_PATTERN),
        ],
      }),
      rePassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^(\+?\d[\d\s-]{8,15})$/)],
      }),
      terms: new FormControl(false, {
        nonNullable: true,
        validators: [Validators.requiredTrue],
      }),
    },
    { validators: passwordMatchValidator },
  );

  readonly passwordStrength = computed<PasswordStrength>(() => {
    const pwd = this.passwordValue();
    if (!pwd) {
      return { label: 'Weak', percent: 0, barClass: 'bg-red-500', textClass: 'text-gray-500' };
    }

    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9\s]/.test(pwd)) score++;

    if (score <= 2) {
      return { label: 'Weak', percent: 25, barClass: 'bg-red-500', textClass: 'text-red-500' };
    }
    if (score === 3) {
      return {
        label: 'Fair',
        percent: 50,
        barClass: 'bg-orange-400',
        textClass: 'text-orange-500',
      };
    }
    if (score === 4) {
      return {
        label: 'Good',
        percent: 75,
        barClass: 'bg-yellow-400',
        textClass: 'text-yellow-600',
      };
    }
    return {
      label: 'Strong',
      percent: 100,
      barClass: 'bg-primary-600',
      textClass: 'text-primary-600',
    };
  });

  constructor() {
    this.registerForm.controls.password.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.passwordValue.set(value));
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  onSubmit(): void {
    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { name, email, password, rePassword, phone } = this.registerForm.getRawValue();
    this.isSubmitting.set(true);

    this.authService
      .register({
        name: name.trim(),
        email: email.trim(),
        password,
        rePassword,
        phone: phone.replace(/[\s-]/g, ''),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastr.success('Your account has been created! Please sign in.', 'Account Created');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const msg =
            err?.error?.errors?.msg ||
            err?.error?.message ||
            'Registration failed. Please check your details and try again.';
          this.errorMessage.set(msg);
          this.toastr.error(msg, 'Registration Failed');
        },
      });
  }
}
