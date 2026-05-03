import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { readApiError } from '../core/api-error';
import { OrdersService, type OrderSummary } from '../services/orders.service';
import { TrackingService, type TrackingResponse } from '../services/tracking.service';

@Component({
  selector: 'app-tracking',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="page">
      <h1>Suivi de livraison</h1>
      <form class="row card" novalidate (ngSubmit)="onFormSubmit($event)">
        <input
          [(ngModel)]="number"
          name="n"
          type="search"
          autocomplete="off"
          placeholder="Ex : TT-2026-001"
        />
        <button class="primary" type="submit" [disabled]="loading">Suivre</button>
      </form>
      @if (error) {
        <p class="err">{{ error }}</p>
      }
      @if (data) {
        <div class="card result">
          <div class="head">
            <div>
              <div class="muted">N° de commande</div>
              <strong>{{ data.trackingNumber }}</strong>
            </div>
            <span class="pill">{{ data.status }}</span>
          </div>
          <p>{{ data.carrierName }} → {{ data.destination }}</p>
          <ul class="events">
            @for (e of data.events; track e.sortIndex) {
              <li [class.done]="e.done">
                <span class="dot"></span>
                <div>
                  <strong>{{ e.title }}</strong>
                  @if (e.description) {
                    <div class="muted small">{{ e.description }}</div>
                  }
                  @if (e.occurredAt) {
                    <div class="muted small">{{ e.occurredAt | date : 'short' }}</div>
                  }
                  @if (e.location) {
                    <div class="loc">{{ e.location }}</div>
                  }
                </div>
              </li>
            }
          </ul>
        </div>
      }
      <h2>Mes commandes</h2>
      @if (orders.length) {
        <ul class="orders">
          @for (o of orders; track o.id) {
            <li class="card o" (click)="pick(o.trackingNumber)">
              <strong>{{ o.trackingNumber }}</strong>
              <span class="muted">{{ o.carrierName }} → {{ o.destination }}</span>
              <span class="pill">{{ o.status }}</span>
            </li>
          }
        </ul>
      } @else {
        <p class="muted">Aucune commande pour le moment.</p>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 720px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    .row {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }
    .row input {
      flex: 1;
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem 1.25rem;
      margin-bottom: 1rem;
    }
    .primary {
      background: var(--green);
      color: #fff;
      border: none;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .pill {
      font-size: 0.8rem;
      background: #e6f1fb;
      color: #185fa5;
      padding: 0.25rem 0.6rem;
      border-radius: 8px;
      text-transform: capitalize;
    }
    .events {
      list-style: none;
      padding: 0;
      margin: 1rem 0 0;
    }
    .events li {
      display: grid;
      grid-template-columns: 16px 1fr;
      gap: 0.75rem;
      padding: 0.5rem 0;
      border-bottom: 1px solid var(--border);
      opacity: 0.65;
    }
    .events li.done {
      opacity: 1;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--border);
      margin-top: 0.35rem;
    }
    .events li.done .dot {
      background: var(--green);
    }
    .muted {
      color: var(--muted);
    }
    .small {
      font-size: 0.8rem;
    }
    .loc {
      font-size: 0.8rem;
      color: var(--green);
    }
    .orders {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .o {
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .err {
      color: #c0392b;
    }
  `,
})
export class TrackingComponent implements OnInit {
  private readonly trackingApi = inject(TrackingService);
  private readonly ordersApi = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);

  number = '';
  loading = false;
  error = '';
  data: TrackingResponse | null = null;
  orders: OrderSummary[] = [];

  ngOnInit(): void {
    const n = this.route.snapshot.queryParamMap.get('n');
    if (n) {
      this.number = n;
      this.load();
    }
    this.ordersApi.mine().subscribe({
      next: (o) => (this.orders = o),
      error: () => {},
    });
  }

  pick(tn: string): void {
    this.number = tn;
    this.load();
  }

  /** Empêche la soumission native du navigateur (rechargement) et lance le suivi. */
  onFormSubmit(ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.load();
  }

  load(): void {
    const raw = this.number.trim().toUpperCase();
    if (!raw) {
      this.error = 'Saisissez d’abord un numéro de suivi (ex. TT-2026-001).';
      this.data = null;
      return;
    }
    this.error = '';
    this.data = null;
    this.loading = true;
    this.trackingApi
      .get(raw)
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (d) => {
          this.data = d;
          this.error = '';
        },
        error: (e) => {
          this.error = readApiError(e, 'Numéro de suivi introuvable ou accès refusé.');
        },
      });
  }
}
