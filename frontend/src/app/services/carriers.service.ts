import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type Carrier = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  pricePerKg: number;
  rating: number;
  daysDeparture: string | null;
  tags: string[];
};

@Injectable({ providedIn: 'root' })
export class CarriersService {
  constructor(private readonly http: HttpClient) {}

  search(destination?: string, origin?: string): Observable<Carrier[]> {
    let params = new HttpParams();
    if (destination?.trim()) params = params.set('destination', destination.trim());
    if (origin?.trim()) params = params.set('origin', origin.trim());
    return this.http.get<Carrier[]>(`${environment.apiUrl}/carriers`, { params });
  }

  getOne(id: string): Observable<Carrier> {
    return this.http.get<Carrier>(`${environment.apiUrl}/carriers/${id}`);
  }
}
