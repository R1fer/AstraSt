import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UiStateService {
  readonly preselectedServices = signal<string[]>([]);
  readonly selectedBudget = signal<string>('');

  scrollTo(id: string): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  startProjectWith(options: { service?: string; budget?: string }): void {
    if (options.service) {
      const current = this.preselectedServices();
      this.preselectedServices.set(current.includes(options.service) ? current : [...current, options.service]);
    }
    if (options.budget) {
      this.selectedBudget.set(options.budget);
    }
    this.scrollTo('contact');
  }
}
