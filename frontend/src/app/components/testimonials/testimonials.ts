import { Component, input } from '@angular/core';
import { Testimonial } from '../../models';
import { IconComponent } from '../icon';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './testimonials.html',
})
export class TestimonialsComponent {
  readonly testimonials = input.required<Testimonial[]>();
}
