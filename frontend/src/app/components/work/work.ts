import { Component, HostListener, effect, inject, input, signal } from '@angular/core';
import { Project } from '../../models';
import { ApiService } from '../../services/api.service';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-work',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './work.html',
  styleUrl: './work.scss',
})
export class WorkComponent {
  private readonly api = inject(ApiService);

  readonly initialProjects = input.required<Project[]>();
  protected readonly categories = ['All', 'Web', 'Mobile', 'AI', 'Cloud'];
  protected readonly activeCategory = signal('All');
  protected readonly projects = signal<Project[]>([]);
  protected readonly filtering = signal(false);
  protected readonly selected = signal<Project | null>(null);

  constructor() {
    effect(() => {
      this.projects.set(this.initialProjects());
    });
  }

  selectCategory(category: string): void {
    this.activeCategory.set(category);
    this.filtering.set(true);
    this.api.getProjects(category).subscribe({
      next: (items) => {
        this.projects.set(items);
        this.filtering.set(false);
      },
      error: () => {
        const all = this.initialProjects();
        this.projects.set(
          category === 'All' ? all : all.filter((p) => p.categories.includes(category)),
        );
        this.filtering.set(false);
      },
    });
  }

  open(project: Project): void {
    this.selected.set(project);
    document.body.style.overflow = 'hidden';
  }

  close(): void {
    this.selected.set(null);
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.selected()) this.close();
  }
}
