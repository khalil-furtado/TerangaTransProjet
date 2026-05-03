import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminPortalService, type AdminOrder } from '../services/admin-portal.service';
import type { TrackingResponse } from '../services/tracking.service';

const STATUSES = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'] as const;

@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <p><a routerLink="/admin">← Admin</a></p>
      <h1>Commandes</h1>
      @if (loading) {
        <p>Chargement…</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Suivi</th>
              <th>Client</th>
              <th>Transporteur</th>
              <th>Montant</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (o of rows; track o.id) {
              <tr>
                <td>
                  <strong>{{ o.trackingNumber }}</strong><br /><small>{{ o.createdAt | date : 'short' }}</small>
                </td>
                <td>{{ o.clientName }}<br /><small class="muted">{{ o.clientEmail }}</small></td>
                <td>{{ o.carrierName }}<br /><small>{{ o.destination }}</small></td>
                <td>{{ o.priceTotal | number : '1.0-0' }} FCFA</td>
                <td>
                  <select [ngModel]="o.status" (ngModelChange)="setStatus(o, $event)" [disabled]="saving === o.id">
                    @for (s of statuses; track s) {
                      <option [value]="s">{{ s }}</option>
                    }
                  </select>
                </td>
                <td>
                  <button type="button" class="link" (click)="openTrack(o.id)">Timeline</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
      @if (track) {
        <div class="modal">
          <div class="box">
            <div class="head">
              <strong>{{ track.trackingNumber }}</strong>
              <button type="button" (click)="track = null">Fermer</button>
            </div>
            <ul>
              @for (e of track.events; track e.sortIndex) {
                <li [class.done]="e.done">{{ e.title }}</li>
              }
            </ul>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 1100px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      font-size: 0.85rem;
    }
    th,
    td {
      padding: 0.55rem 0.65rem;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    th {
      background: #f4faf7;
      font-size: 0.7rem;
      text-transform: uppercase;
    }
    select {
      max-width: 140px;
      font-size: 0.8rem;
    }
    .link {
      background: none;
      border: none;
      color: var(--green);
      font-weight: 600;
      cursor: pointer;
      text-decoration: underline;
    }
    .muted {
      color: var(--muted);
    }
    a {
      color: var(--green);
      font-weight: 600;
    }
    .modal {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 50;
      padding: 1rem;
    }
    .box {
      background: #fff;
      border-radius: 12px;
      padding: 1rem 1.25rem;
      max-width: 420px;
      width: 100%;
      max-height: 80vh;
      overflow: auto;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }
    .box ul {
      margin: 0;
      padding-left: 1.1rem;
    }
    .box li {
      margin: 0.35rem 0;
      opacity: 0.55;
    }
    .box li.done {
      opacity: 1;
      font-weight: 600;
    }
  `,
})
export class AdminOrdersComponent implements OnInit {
  private readonly api = inject(AdminPortalService);
  readonly statuses = [...STATUSES];
  rows: AdminOrder[] = [];
  loading = true;
  saving: string | null = null;
  track: TrackingResponse | null = null;

  ngOnInit(): void {
    this.api.orders().subscribe((list) => {
      this.rows = list;
      this.loading = false;
    });
  }

  setStatus(o: AdminOrder, status: string): void {
    this.saving = o.id;
    this.api.setOrderStatus(o.id, status).subscribe({
      next: () => {
        o.status = status;
        this.saving = null;
      },
      error: () => {
        this.saving = null;
      },
    });
  }

  openTrack(id: string): void {
    this.api.orderTracking(id).subscribe((t) => (this.track = t));
  }
}
