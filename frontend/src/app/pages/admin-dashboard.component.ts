import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { AdminPortalService } from '../services/admin-portal.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink],
  template: `
    <div class="page">
      <h1>Administration</h1>
      <nav class="sub">
        <a routerLink="/admin/utilisateurs">Utilisateurs</a>
        <a routerLink="/admin/transporteurs">Transporteurs</a>
        <a routerLink="/admin/commandes">Commandes</a>
      </nav>
      @if (loading) {
        <p>Chargement…</p>
      } @else if (err) {
        <p class="err">{{ err }}</p>
      } @else if (stats) {
        <div class="grid">
          <div class="card"><div class="k">{{ stats.users }}</div><div class="l">Utilisateurs</div></div>
          <div class="card"><div class="k">{{ stats.carriers }}</div><div class="l">Transporteurs actifs</div></div>
          <div class="card"><div class="k">{{ stats.orders }}</div><div class="l">Commandes</div></div>
        </div>
        <h2>Répartition des statuts</h2>
        <ul class="list">
          @for (kv of statusEntries; track kv[0]) {
            <li><strong>{{ kv[0] }}</strong> : {{ kv[1] }}</li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 900px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    .sub {
      display: flex;
      gap: 0.75rem;
      margin: 1rem 0 1.5rem;
      flex-wrap: wrap;
    }
    .sub a {
      color: var(--green);
      font-weight: 600;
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
    }
    h2 {
      font-size: 1rem;
      margin: 1.5rem 0 0.5rem;
    }
    .list {
      margin: 0;
      padding-left: 1.2rem;
    }
    .err {
      color: #c0392b;
    }
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminPortalService);

  loading = true;
  err = '';
  stats: { users: number; carriers: number; orders: number; ordersByStatus: Record<string, number> } | null = null;
  statusEntries: [string, number][] = [];

  ngOnInit(): void {
    this.api.stats().subscribe({
      next: (s) => {
        this.stats = s;
        this.statusEntries = Object.entries(s.ordersByStatus || {});
        this.loading = false;
      },
      error: (e) => {
        this.err = readApiError(e, 'Accès refusé ou chargement des statistiques impossible.');
        this.loading = false;
      },
    });
  }
}
