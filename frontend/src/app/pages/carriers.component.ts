import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { CarriersService, type Carrier } from '../services/carriers.service';

@Component({
  selector: 'app-carriers',
  imports: [FormsModule, RouterLink, DecimalPipe],
  template: `
    <div class="page">
      <h1>Transporteurs</h1>
      <div class="filters card">
        <div class="row">
          <div>
            <label>Destination</label>
            <input [(ngModel)]="destination" placeholder="Paris, Lyon…" />
          </div>
          <div>
            <label>Origine (optionnel)</label>
            <input [(ngModel)]="origin" placeholder="Dakar…" />
          </div>
          <button type="button" class="primary" (click)="load()">Rechercher</button>
        </div>
      </div>
      @if (loading) {
        <p>Chargement…</p>
      } @else if (error) {
        <p class="err">{{ error }}</p>
      } @else {
        <p class="count">{{ carriers.length }} résultat(s)</p>
        <ul class="list">
          @for (c of carriers; track c.id) {
            <li class="card item">
              <div>
                <strong>{{ c.name }}</strong>
                <div class="muted">{{ c.origin }} → {{ c.destination }}</div>
                <div class="tags">
                  @for (t of c.tags; track t) {
                    <span>{{ t }}</span>
                  }
                </div>
              </div>
              <div class="right">
                <div class="price">{{ c.pricePerKg | number : '1.0-0' }} <small>FCFA / kg</small></div>
                <div class="rating">★ {{ c.rating }}</div>
                <a class="btn" [routerLink]="['/commandes']" [queryParams]="{ carrierId: c.id }">Commander</a>
              </div>
            </li>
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
    .filters .row {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: flex-end;
    }
    .filters label {
      display: block;
      font-size: 0.8rem;
      font-weight: 600;
      margin-bottom: 0.25rem;
    }
    .filters input {
      min-width: 180px;
      padding: 0.5rem 0.65rem;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem 1.25rem;
    }
    .list {
      list-style: none;
      padding: 0;
      margin: 1rem 0 0;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .item {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .right {
      text-align: right;
    }
    .price {
      font-size: 1.35rem;
      font-weight: 700;
      color: var(--green);
    }
    .price small {
      font-size: 0.75rem;
      color: var(--muted);
      font-weight: 400;
    }
    .rating {
      font-size: 0.9rem;
      color: var(--muted);
    }
    .btn {
      display: inline-block;
      margin-top: 0.5rem;
      padding: 0.45rem 0.85rem;
      background: var(--green-light);
      color: var(--green-dark);
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
    }
    .tags span {
      display: inline-block;
      font-size: 0.7rem;
      background: #e8f5f0;
      color: #0f6e56;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
      margin-right: 0.25rem;
      margin-top: 0.35rem;
    }
    .primary {
      background: var(--green);
      color: #fff;
      border: none;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      height: fit-content;
    }
    .muted {
      color: var(--muted);
      font-size: 0.85rem;
    }
    .err {
      color: #c0392b;
    }
    .count {
      color: var(--muted);
      margin-top: 1rem;
    }
  `,
})
export class CarriersComponent implements OnInit {
  private readonly api = inject(CarriersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  destination = '';
  origin = '';
  carriers: Carrier[] = [];
  loading = false;
  error = '';

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((q) => {
      this.destination = q.get('destination') || '';
      this.origin = q.get('origin') || '';
      this.fetch();
    });
  }

  /** Met à jour l’URL puis le flux queryParamMap déclenche fetch */
  load(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { destination: this.destination || null, origin: this.origin || null },
      replaceUrl: true,
    });
  }

  private fetch(): void {
    this.loading = true;
    this.error = '';
    this.api.search(this.destination, this.origin).subscribe({
      next: (list) => {
        this.carriers = list;
        this.loading = false;
      },
      error: (e) => {
        this.error = readApiError(e, 'Impossible de charger la liste des transporteurs.');
        this.loading = false;
      },
    });
  }
}
