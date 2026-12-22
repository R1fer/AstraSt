import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { UiStateService } from '../../services/ui-state.service';
@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.html',
})
export class FooterComponent {
  private readonly api = inject(ApiService);
  protected readonly ui = inject(UiStateService);

  protected readonly apiOnline = signal<boolean | null>(null);
  protected readonly apiFramework = signal('FastAPI');

  constructor() {
    this.api.getHealth().subscribe({
      next: (h) => {
        this.apiOnline.set(true);
        this.apiFramework.set(h.framework);
      },
      error: () => this.apiOnline.set(false),
    });
  }

  go(id: string): void {
    this.ui.scrollTo(id);
  }
}
