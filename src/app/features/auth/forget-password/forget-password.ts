import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ResetPassword } from './components/reset-password/reset-password';
import { SendResetCode } from './components/send-reset-code/send-reset-code';
import { VerifyResetCode } from './components/verify-reset-code/verify-reset-code';

type ResetPhase = 1 | 2 | 3;

@Component({
  imports: [RouterLink, SendResetCode, VerifyResetCode, ResetPassword],
  selector: 'app-forget-password',
  styleUrl: './forget-password.css',
  templateUrl: './forget-password.html',
})
export class ForgetPassword {
  private readonly router = inject(Router);

  readonly phase = signal<ResetPhase>(1);
  readonly submittedEmail = signal('');

  onCodeSent(email: string): void {
    this.submittedEmail.set(email);
    this.phase.set(2);
  }

  onCodeVerified(): void {
    this.phase.set(3);
  }

  onChangeEmail(): void {
    this.phase.set(1);
  }

  onPasswordReset(): void {
    this.router.navigate(['/login']);
  }
}
