import { Component, input, signal } from '@angular/core';
import { StackCategory } from '../../models';

@Component({
  selector: 'app-stack',
  standalone: true,
  templateUrl: './stack.html',
})
export class StackComponent {
  readonly stack = input.required<StackCategory[]>();
  protected readonly activeId = signal('frontend');

  select(id: string): void {
    this.activeId.set(id);
  }

  activeItems(items: StackCategory[]): string[] {
    return items.find((s) => s.id === this.activeId())?.items ?? items[0]?.items ?? [];
  }

  activeHeadline(items: StackCategory[]): string {
    return items.find((s) => s.id === this.activeId())?.headline ?? items[0]?.headline ?? '';
  }
}
