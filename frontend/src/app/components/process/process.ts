import { Component, input, signal } from '@angular/core';
import { ProcessStep } from '../../models';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-process',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './process.html',
})
export class ProcessComponent {
  readonly steps = input.required<ProcessStep[]>();
  protected readonly activeIndex = signal(0);

  select(index: number): void {
    this.activeIndex.set(index);
  }
}
