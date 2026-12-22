import { Component, inject, input } from '@angular/core';
import { Service } from '../../models';
import { UiStateService } from '../../services/ui-state.service';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './services.html',
})
export class ServicesComponent {
  private readonly ui = inject(UiStateService);
  readonly services = input.required<Service[]>();

  inquire(service: Service): void {
    this.ui.startProjectWith({ service: service.title });
  }
}
