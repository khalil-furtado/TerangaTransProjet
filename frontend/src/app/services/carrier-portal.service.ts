import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type CarrierProfile = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  pricePerKg: number;
  rating: number;
  daysDeparture: string | null;
  tags: string[];
  active: boolean;
};

export type CarrierOrderRow = {
  id: string;
  trackingNumber: string;
  origin: string;
  destination: string;
  status: string;
  priceTotal: number;
  weightKg: number;
  createdAt: string;
  recipientName: string;
  clientName: string;
  clientEmail: string;
};

@Injectable({ providedIn: 'root' })
export class CarrierPortalService {
  constructor(private readonly http: HttpClient) {}

  profile(): Observable<CarrierProfile> {
    return this.http.get<CarrierProfile>(`${environment.apiUrl}/carrier/me`);
  }

  updateProfile(body: Partial<{
    name: string;
    origin: string;
    destination: string;
    pricePerKg: number;
    daysDeparture: string;
    tags: string[];
  }>): Observable<{ ok: boolean }> {
    return this.http.patch<{ ok: boolean }>(`${environment.apiUrl}/carrier/me`, body);
  }

  orders(): Observable<CarrierOrderRow[]> {
    return this.http.get<CarrierOrderRow[]>(`${environment.apiUrl}/carrier/orders`);
  }

  setOrderStatus(orderId: string, status: string): Observable<{ ok: boolean; status: string }> {
    return this.http.patch<{ ok: boolean; status: string }>(
      `${environment.apiUrl}/carrier/orders/${orderId}/status`,
      { status }
    );
  }
}
