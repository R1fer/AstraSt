import { Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { ContactResponse } from '../../models';
import { UiStateService } from '../../services/ui-state.service';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent],
  templateUrl: './contact.html',
})
export class ContactComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  protected readonly ui = inject(UiStateService);

  readonly serviceOptions = input<string[]>([
    'Web Applications',
    'Backend & APIs',
    'AI & ML Integration',
    'Mobile Apps',
    'Cloud & DevOps',
    'UI/UX & Product Design',
  ]);
  readonly email = input<string>('hello@astra.studio');
  readonly phone = input<string>('+1 (415) 555-0198');
  readonly location = input<string>('Berlin · New York · Remote worldwide');

  protected readonly budgets = ['Under $15k', '$15k – $25k', '$25k – $60k', '$60k+', 'Not sure yet'];
  protected readonly selectedServices = signal<string[]>([]);
  protected readonly selectedBudget = signal<string>('Not sure yet');
  protected readonly submitting = signal(false);
  protected readonly result = signal<ContactResponse | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    company: [''],
    message: ['', [Validators.required, Validators.minLength(15)]],
  });

  constructor() {
    effect(() => {
      const fromUi = this.ui.preselectedServices();
      if (fromUi.length) this.selectedServices.set([...new Set(fromUi)]);
    });
    effect(() => {
      const budget = this.ui.selectedBudget();
      if (budget) this.selectedBudget.set(budget);
    });
  }

  toggleService(title: string): void {
    const current = this.selectedServices();
    if (current.includes(title)) {
      this.selectedServices.set(current.filter((s) => s !== title));
    } else {
      this.selectedServices.set([...current, title]);
    }
  }

  isInvalid(control: 'name' | 'email' | 'message'): boolean {
    const c = this.form.controls[control];
    return c.invalid && (c.dirty || c.touched);
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    const raw = this.form.getRawValue();
    this.api
      .submitContact({
        name: raw.name,
        email: raw.email,
        company: raw.company || undefined,
        budget: this.selectedBudget(),
        services: this.selectedServices(),
        message: raw.message,
      })
      .subscribe({
        next: (res) => {
          this.result.set(res);
          this.submitting.set(false);
          this.form.reset({ name: '', email: '', company: '', message: '' });
        },
        error: (err) => {
          this.submitting.set(false);
          const detail = err?.error?.detail;
          this.errorMessage.set(
            Array.isArray(detail)
              ? detail.map((d: { msg?: string }) => d.msg).join('. ')
              : 'Something went wrong sending your brief. Please try again or email us directly.',
          );
        },
      });
  }

  resetResult(): void {
    this.result.set(null);
    this.selectedServices.set([]);
    this.ui.preselectedServices.set([]);
    this.ui.selectedBudget.set('');
  }
}
