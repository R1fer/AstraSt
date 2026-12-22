import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { SiteBundle } from '../models';

@Injectable({ providedIn: 'root' })
export class StudioDataService {
  private readonly api = inject(ApiService);

  readonly site = signal<SiteBundle | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getSite().subscribe({
      next: (bundle) => {
        this.site.set(bundle);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not reach the Astra API. Make sure the FastAPI server is running.');
        this.loading.set(false);
      },
    });
  }
}
