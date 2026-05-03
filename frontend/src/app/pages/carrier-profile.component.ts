import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { CarrierPortalService, type CarrierProfile } from '../services/carrier-portal.service';

@Component({
  selector: 'app-carrier-profile',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page">
      <p><a routerLink="/transporteur">← Tableau transporteur</a></p>
      <h1>Profil & tarifs</h1>
      @if (loading) {
        <p>Chargement…</p>
      } @else if (err) {
        <p class="err">{{ err }}</p>
      } @else if (model) {
        <form class="card" (ngSubmit)="save()">
          <label>Nom affiché</label>
          <input [(ngModel)]="model.name" name="n" required />
          <label>Origine (ville / zone)</label>
          <input [(ngModel)]="model.origin" name="o" required />
          <label>Destination</label>
          <input [(ngModel)]="model.destination" name="d" required />
          <label>Prix au kg (FCFA)</label>
          <input type="number" [(ngModel)]="model.pricePerKg" name="p" required min="1" />
          <label>Jours de départ</label>
          <input [(ngModel)]="model.daysDeparture" name="days" />
          <label>Tags (séparés par des virgules)</label>
          <input [(ngModel)]="tagsStr" name="tags" />
          @if (msg) {
            <p class="ok">{{ msg }}</p>
          }
          <button class="primary" type="submit" [disabled]="saving">Enregistrer</button>
        </form>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 520px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.25rem;
    }
    label {
      font-size: 0.8rem;
      font-weight: 600;
    }
    input {
      padding: 0.5rem 0.65rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-bottom: 0.35rem;
    }
    .primary {
      margin-top: 0.5rem;
      background: var(--green);
      color: #fff;
      border: none;
      padding: 0.65rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .ok {
      color: #0f6e56;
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
export class CarrierProfileComponent implements OnInit {
  private readonly api = inject(CarrierPortalService);

  model: CarrierProfile | null = null;
  tagsStr = '';
  loading = true;
  err = '';
  msg = '';
  saving = false;

  ngOnInit(): void {
    this.api.profile().subscribe({
      next: (p) => {
        this.model = { ...p, daysDeparture: p.daysDeparture };
        this.tagsStr = p.tags.join(', ');
        this.loading = false;
      },
      error: (e) => {
        this.err = readApiError(e, 'Profil transporteur introuvable.');
        this.loading = false;
      },
    });
  }

  save(): void {
    if (!this.model) return;
    this.msg = '';
    this.saving = true;
    const tags = this.tagsStr
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    this.api
      .updateProfile({
        name: this.model.name,
        origin: this.model.origin,
        destination: this.model.destination,
        pricePerKg: this.model.pricePerKg,
        daysDeparture: this.model.daysDeparture || undefined,
        tags,
      })
      .subscribe({
        next: () => {
          this.msg = 'Profil mis à jour.';
          this.saving = false;
        },
        error: () => {
          this.saving = false;
        },
      });
  }
}
