import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type TrackingEvent = {
  sortIndex: number;
  title: string;
  description: string | null;
  location: string | null;
  occurredAt: string | null;
  done: boolean;
};

export type TrackingResponse = {
  trackingNumber: string;
  status: string;
  destination: string;
  carrierName: string;
  createdAt: string;
  events: TrackingEvent[];
};

@Injectable({ providedIn: 'root' })
export class TrackingService {
  constructor(private readonly http: HttpClient) {}

  get(trackingNumber: string): Observable<TrackingResponse> {
    return this.http.get<TrackingResponse>(`${environment.apiUrl}/tracking/${encodeURIComponent(trackingNumber)}`);
  }
}
