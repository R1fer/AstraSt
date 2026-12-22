import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  input,
  signal,
  viewChild,
  inject,
} from '@angular/core';
import { Stat } from '../../models';
import { UiStateService } from '../../services/ui-state.service';
import { IconComponent } from '../icon';

interface Star {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  private readonly ui = inject(UiStateService);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('stars');
  private rafId = 0;
  private stars: Star[] = [];

  readonly stats = input<Stat[]>([
    { id: 'products', value: 120, suffix: '+', label: 'Products launched' },
    { id: 'retention', value: 98, suffix: '%', label: 'Client retention' },
    { id: 'engineers', value: 45, suffix: '', label: 'Senior engineers' },
    { id: 'countries', value: 14, suffix: '', label: 'Countries served' },
  ]);
  readonly clients = input<string[]>(['HELIOS PAY', 'NEBULA HEALTH', 'ORBITA', 'VEGA COMMERCE', 'PULSEFIT']);

  protected readonly displayStats = signal<string[]>(['120+', '98%', '45', '14']);

  ngAfterViewInit(): void {
    this.animateCounters();
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    this.stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.3,
      speed: Math.random() * 0.25 + 0.05,
      alpha: Math.random() * 0.7 + 0.2,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of this.stars) {
        s.y -= s.speed;
        if (s.y < 0) s.y = canvas.height;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(196, 204, 255, ${s.alpha})`;
        ctx.fill();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    tick();

    this.resizeHandler = resize;
  }

  private resizeHandler?: () => void;

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
  }

  private animateCounters(): void {
    const start = performance.now();
    const duration = 1400;
    const run = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.displayStats.set(
        this.stats().map((s) => `${Math.round(s.value * eased)}${s.suffix}`),
      );
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  scrollTo(id: string): void {
    this.ui.scrollTo(id);
  }
}
