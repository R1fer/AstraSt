import { Component, HostListener, signal, inject } from '@angular/core';
import { UiStateService } from '../../services/ui-state.service';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class NavbarComponent {
  protected readonly ui = inject(UiStateService);
  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);

  protected readonly links = [
    { id: 'services', label: 'Services' },
    { id: 'work', label: 'Work' },
    { id: 'process', label: 'Process' },
    { id: 'stack', label: 'Stack' },
    { id: 'pricing', label: 'Pricing' },
  ];

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  go(id: string): void {
    this.menuOpen.set(false);
    this.ui.scrollTo(id);
  }
}
