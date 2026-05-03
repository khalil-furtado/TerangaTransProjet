import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { CarrierPortalService, type CarrierOrderRow } from '../services/carrier-portal.service';

const STATUSES = ['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'] as const;

@Component({
  selector: 'app-carrier-orders',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="page">
      <p><a routerLink="/transporteur">← Tableau transporteur</a></p>
      <h1>Commandes sur mon profil</h1>
      @if (loading) {
        <p>Chargement…</p>
      } @else if (err) {
        <p class="err">{{ err }}</p>
      } @else if (!rows.length) {
        <p class="muted">Aucune commande pour l’instant.</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Suivi</th>
              <th>Client</th>
              <th>Trajet</th>
              <th>Montant</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            @for (o of rows; track o.id) {
              <tr>
                <td><strong>{{ o.trackingNumber }}</strong><br /><small>{{ o.createdAt | date : 'short' }}</small></td>
                <td>{{ o.clientName }}<br /><small class="muted">{{ o.clientEmail }}</small></td>
                <td>{{ o.origin }} → {{ o.destination }}<br /><small>{{ o.weightKg }} kg</small></td>
                <td>{{ o.priceTotal | number : '1.0-0' }} FCFA</td>
                <td>
                  <select [ngModel]="o.status" (ngModelChange)="update(o, $event)" [disabled]="savingId === o.id">
                    @for (s of statuses; track s) {
                      <option [value]="s">{{ label(s) }}</option>
                    }
                  </select>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 1000px;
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
    }
    th,
    td {
      text-align: left;
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid var(--border);
      font-size: 0.9rem;
      vertical-align: top;
    }
    th {
      background: #f4faf7;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    select {
      padding: 0.35rem 0.5rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      max-width: 160px;
    }
    .muted {
      color: var(--muted);
    }
    .err {
      color: #c0392b;
    }
    a {
      color: var(--green);
      font-weight: 600;
    }
  `,
})
export class CarrierOrdersComponent implements OnInit {
  private readonly api = inject(CarrierPortalService);

  readonly statuses = [...STATUSES];
  rows: CarrierOrderRow[] = [];
  loading = true;
  err = '';
  savingId: string | null = null;

  ngOnInit(): void {
    this.refresh();
  }

  label(s: string): string {
    const m: Record<string, string> = {
      pending: 'En attente',
      confirmed: 'Confirmée',
      in_transit: 'En transit',
      delivered: 'Livrée',
      cancelled: 'Annulée',
    };
    return m[s] || s;
  }

  refresh(): void {
    this.loading = true;
    this.api.orders().subscribe({
      next: (list) => {
        this.rows = list;
        this.loading = false;
      },
      error: (e) => {
        this.err = readApiError(e, 'Impossible de charger les commandes.');
        this.loading = false;
      },
    });
  }

  update(o: CarrierOrderRow, status: string): void {
    this.savingId = o.id;
    this.api.setOrderStatus(o.id, status).subscribe({
      next: () => {
        o.status = status;
        this.savingId = null;
      },
      error: () => {
        this.savingId = null;
        this.refresh();
      },
    });
  }
}
