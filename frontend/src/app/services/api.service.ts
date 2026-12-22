import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ContactPayload, ContactResponse, HealthStatus, Project, SiteBundle } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  getSite(): Observable<SiteBundle> {
    return this.http.get<SiteBundle>(`${this.baseUrl}/site`);
  }

  getProjects(category = 'All'): Observable<Project[]> {
    return this.http.get<Project[]>(`${this.baseUrl}/projects`, {
      params: category === 'All' ? {} : { category },
    });
  }

  submitContact(payload: ContactPayload): Observable<ContactResponse> {
    return this.http.post<ContactResponse>(`${this.baseUrl}/contact`, payload);
  }

  getHealth(): Observable<HealthStatus> {
    return this.http.get<HealthStatus>(`${this.baseUrl}/health`);
  }
}
