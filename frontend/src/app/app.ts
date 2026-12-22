import { Component, computed, inject } from '@angular/core';
import { StudioDataService } from './services/studio-data.service';
import { NavbarComponent } from './components/navbar/navbar';
import { HeroComponent } from './components/hero/hero';
import { ServicesComponent } from './components/services/services';
import { WorkComponent } from './components/work/work';
import { ProcessComponent } from './components/process/process';
import { StackComponent } from './components/stack/stack';
import { TestimonialsComponent } from './components/testimonials/testimonials';
import { EngagementComponent } from './components/engagement/engagement';
import { ContactComponent } from './components/contact/contact';
import { FooterComponent } from './components/footer/footer';

@Component({
  selector: 'app-root',
  imports: [
    NavbarComponent,
    HeroComponent,
    ServicesComponent,
    WorkComponent,
    ProcessComponent,
    StackComponent,
    TestimonialsComponent,
    EngagementComponent,
    ContactComponent,
    FooterComponent,
  ],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly studio = inject(StudioDataService);

  protected readonly defaultStats = [
    { id: 'products', value: 120, suffix: '+', label: 'Products launched' },
    { id: 'retention', value: 98, suffix: '%', label: 'Client retention' },
    { id: 'engineers', value: 45, suffix: '', label: 'Senior engineers' },
    { id: 'countries', value: 14, suffix: '', label: 'Countries served' },
  ];
  protected readonly defaultClients = [
    'HELIOS PAY',
    'NEBULA HEALTH',
    'ORBITA',
    'VEGA COMMERCE',
    'PULSEFIT',
  ];
  protected readonly defaultServiceTitles = [
    'Web Applications',
    'Backend & APIs',
    'AI & ML Integration',
    'Mobile Apps',
    'Cloud & DevOps',
    'UI/UX & Product Design',
  ];

  protected readonly serviceTitles = computed(() => {
    const s = this.studio.site();
    return s ? s.services.map((srv) => srv.title) : undefined;
  });

  constructor() {
    this.studio.load();
  }
}
