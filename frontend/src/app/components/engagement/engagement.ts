import { Component, inject, input, signal } from '@angular/core';
import { EngagementModel, Faq } from '../../models';
import { UiStateService } from '../../services/ui-state.service';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-engagement',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './engagement.html',
})
export class EngagementComponent {
  private readonly ui = inject(UiStateService);

  readonly models = input.required<EngagementModel[]>();
  readonly faqs = input.required<Faq[]>();

  protected readonly openFaq = signal<number | null>(0);

  toggleFaq(index: number): void {
    this.openFaq.set(this.openFaq() === index ? null : index);
  }

  choose(model: EngagementModel): void {
    const budgetMap: Record<string, string> = {
      discovery: '$5k – $15k',
      dedicated: '$25k – $60k',
      project: '$60k+',
    };
    this.ui.startProjectWith({ budget: budgetMap[model.id] ?? 'Not sure yet' });
  }
}
