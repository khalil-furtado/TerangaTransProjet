import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { CarrierPortalService } from '../services/carrier-portal.service';

@Component({
  selector: 'app-carrier-dashboard',
  imports: [RouterLink, DecimalPipe],
  template: `
    <div class="page">
      <h1>Espace transporteur</h1>
      <p class="muted">Gérez vos trajets, commandes attribuées à votre profil GP.</p>
      <div class="actions">
        <a routerLink="/transporteur/commandes">Commandes</a>
        <a routerLink="/transporteur/profil">Mon profil & tarifs</a>
      </div>
      @if (loading) {
        <p>Chargement…</p>
      } @else if (err) {
        <p class="err">{{ err }}</p>
      } @else {
        <div class="grid">
          <div class="card">
            <div class="k">{{ pending }}</div>
            <div class="l">En attente</div>
          </div>
          <div class="card">
            <div class="k">{{ transit }}</div>
            <div class="l">En cours</div>
          </div>
          <div class="card">
            <div class="k">{{ done }}</div>
            <div class="l">Livrées</div>
          </div>
          <div class="card">
            <div class="k">{{ revenue | number : '1.0-0' }}</div>
            <div class="l">FCFA (total commandes)</div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 900px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    .muted {
      color: var(--muted);
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      margin: 1rem 0 1.5rem;
      flex-wrap: wrap;
    }
    .actions a {
      padding: 0.5rem 1rem;
      background: var(--green);
      color: #fff;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.9rem;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 1rem;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem;
      text-align: center;
    }
    .k {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--green);
    }
    .l {
      font-size: 0.85rem;
      color: var(--muted);
      margin-top: 0.25rem;
    }
    .err {
      color: #c0392b;
    }
  `,
})
export class CarrierDashboardComponent implements OnInit {
  private readonly api = inject(CarrierPortalService);

  loading = true;
  err = '';
  pending = 0;
  transit = 0;
  done = 0;
  revenue = 0;

  ngOnInit(): void {
    this.api.orders().subscribe({
      next: (rows) => {
        this.pending = rows.filter((o) => o.status === 'pending').length;
        this.transit = rows.filter((o) =>
          ['confirmed', 'in_transit'].includes(o.status)
        ).length;
        this.done = rows.filter((o) => o.status === 'delivered').length;
        this.revenue = rows.reduce((s, o) => s + o.priceTotal, 0);
        this.loading = false;
      },
      error: (e) => {
        this.err = readApiError(e, 'Impossible de charger le tableau de bord transporteur.');
        this.loading = false;
      },
    });
  }
}
