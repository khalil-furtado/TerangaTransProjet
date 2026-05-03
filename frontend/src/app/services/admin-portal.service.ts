import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import type { TrackingResponse } from './tracking.service';

export type AdminStats = {
  users: number;
  carriers: number;
  orders: number;
  ordersByStatus: Record<string, number>;
};

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  /** Renseigné surtout pour les transporteurs ; visible uniquement côté admin. */
  phone: string | null;
};
export type AdminCarrier = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  pricePerKg: number;
  active: boolean;
  ownerUserId: string | null;
  ownerEmail: string | null;
  /** Téléphone du compte propriétaire (transporteur) — réservé admin. */
  ownerPhone: string | null;
};
export type AdminOrder = {
  id: string;
  trackingNumber: string;
  status: string;
  priceTotal: number;
  weightKg: number;
  createdAt: string;
  destination: string;
  carrierName: string;
  clientEmail: string;
  clientName: string;
};

@Injectable({ providedIn: 'root' })
export class AdminPortalService {
  constructor(private readonly http: HttpClient) {}

  stats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${environment.apiUrl}/admin/stats`);
  }

  users(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${environment.apiUrl}/admin/users`);
  }

  carriers(): Observable<AdminCarrier[]> {
    return this.http.get<AdminCarrier[]>(`${environment.apiUrl}/admin/carriers`);
  }

  patchCarrier(id: string, body: { active?: boolean; ownerUserId?: string | null }): Observable<{ ok: boolean }> {
    return this.http.patch<{ ok: boolean }>(`${environment.apiUrl}/admin/carriers/${id}`, body);
  }

  orders(): Observable<AdminOrder[]> {
    return this.http.get<AdminOrder[]>(`${environment.apiUrl}/admin/orders`);
  }

  setOrderStatus(id: string, status: string): Observable<{ ok: boolean }> {
    return this.http.patch<{ ok: boolean }>(`${environment.apiUrl}/admin/orders/${id}/status`, { status });
  }

  orderTracking(id: string): Observable<TrackingResponse> {
    return this.http.get<TrackingResponse>(`${environment.apiUrl}/admin/orders/${id}/tracking`);
  }
}
