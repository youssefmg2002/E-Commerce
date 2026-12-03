import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';

@Component({
  imports: [FormsModule],
  selector: 'app-home-contact',
  styleUrl: './home-contact.css',
  templateUrl: './home-contact.html',
})
export class HomeContact {
  private readonly toastr = inject(ToastrService);

  readonly email = signal('');

  readonly perks = [
    { icon: 'fa-solid fa-leaf', label: 'Fresh Picks Weekly' },
    { icon: 'fa-solid fa-truck', label: 'Free Delivery Codes' },
    { icon: 'fa-solid fa-tag', label: 'Members-Only Deals' },
  ];

  onSubscribe(): void {
    const value = this.email().trim();
    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.toastr.error('Please enter a valid email address');
      return;
    }

    this.toastr.success('Thanks for subscribing to our newsletter!');
    this.email.set('');
  }
}
