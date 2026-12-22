export interface Stat {
  id: string;
  value: number;
  suffix: string;
  label: string;
}

export interface Brand {
  name: string;
  tagline: string;
  email: string;
  phone: string;
  location: string;
}

export interface Service {
  id: string;
  icon: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  startingAt: string;
  timeline: string;
  accent: string;
}

export interface Metric {
  value: string;
  label: string;
}

export interface Project {
  id: string;
  title: string;
  client: string;
  category: string;
  categories: string[];
  year: string;
  tagline: string;
  summary: string;
  challenge: string;
  solution: string;
  metrics: Metric[];
  stack: string[];
  gradient: string;
  symbol: string;
}

export interface ProcessStep {
  step: string;
  title: string;
  duration: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  icon: string;
}

export interface StackCategory {
  id: string;
  label: string;
  headline: string;
  items: string[];
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  initials: string;
  project: string;
}

export interface EngagementModel {
  id: string;
  name: string;
  price: string;
  unit: string;
  description: string;
  features: string[];
  featured: boolean;
  badge?: string;
  cta: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface SiteBundle {
  brand: Brand;
  stats: Stat[];
  clients: string[];
  services: Service[];
  projects: Project[];
  process: ProcessStep[];
  stack: StackCategory[];
  testimonials: Testimonial[];
  engagementModels: EngagementModel[];
  faqs: Faq[];
}

export interface ContactPayload {
  name: string;
  email: string;
  company?: string;
  budget: string;
  services: string[];
  message: string;
}

export interface ContactResponse {
  ok: boolean;
  reference: string;
  message: string;
  eta: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  framework: string;
  version: string;
}
