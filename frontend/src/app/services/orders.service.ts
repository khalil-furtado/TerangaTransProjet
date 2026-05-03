import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type CreateOrderDto = {
  carrierId: string;
  originCity: string;
  destinationCity: string;
  weightKg: number;
  packageType?: string;
  description?: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
};

export type OrderSummary = {
  id: string;
  trackingNumber: string;
  destination: string;
  status: string;
  priceTotal: number;
  weightKg: number;
  createdAt: string;
  carrierName: string;
};

@Injectable({ providedIn: 'root' })
export class OrdersService {
  constructor(private readonly http: HttpClient) {}

  create(dto: CreateOrderDto): Observable<{ id: string; trackingNumber: string; priceTotal: number; status: string }> {
    return this.http.post(`${environment.apiUrl}/orders`, dto) as Observable<{
      id: string;
      trackingNumber: string;
      priceTotal: number;
      status: string;
    }>;
  }

  mine(): Observable<OrderSummary[]> {
    return this.http.get<OrderSummary[]>(`${environment.apiUrl}/orders/mine`);
  }
}
