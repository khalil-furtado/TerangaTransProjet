import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type Appointment = {
  id: string;
  atIso: string;
  slotTime: string;
  type: 'pickup' | 'delivery';
  status: string;
  carrierId: string | null;
  carrierName: string | null;
};

@Injectable({ providedIn: 'root' })
export class AppointmentsService {
  constructor(private readonly http: HttpClient) {}

  mine(): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${environment.apiUrl}/appointments/mine`);
  }

  create(body: {
    carrierId?: string;
    atIso: string;
    slotTime: string;
    type: 'pickup' | 'delivery';
  }): Observable<{ id: string; status: string }> {
    return this.http.post(`${environment.apiUrl}/appointments`, body) as Observable<{ id: string; status: string }>;
  }
}
