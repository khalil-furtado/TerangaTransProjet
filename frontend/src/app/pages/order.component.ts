import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { CarriersService, type Carrier } from '../services/carriers.service';
import { OrdersService } from '../services/orders.service';

@Component({
  selector: 'app-order',
  imports: [FormsModule, RouterLink, DecimalPipe],
  template: `
    <div class="order-page">
      <header class="order-hero" aria-labelledby="order-title">
        <div class="order-hero-bg" aria-hidden="true"></div>
        <div class="order-hero-inner">
          <p class="order-kicker">Commandes — client</p>
          <h1 id="order-title">Nouvelle commande</h1>
          <p>Indiquez le colis et le destinataire. Le total s’ajuste en fonction du poids et du tarif du transporteur.</p>
        </div>
      </header>

      <div class="order-wrap">
        @if (!carrier) {
          <div class="empty-card">
            <div class="empty-icon" aria-hidden="true">📦</div>
            @if (error) {
              <p class="err" role="alert">{{ error }}</p>
            }
            <p>
              Pour passer une commande, choisissez d’abord un transporteur (tarif, trajet) sur la page dédiée.
            </p>
            <a routerLink="/transporteurs">Voir les transporteurs</a>
          </div>
        } @else {
          <div class="carrier-card">
            <div class="carrier-ico" aria-hidden="true">🚚</div>
            <div class="carrier-body">
              <h2 class="carrier-name">{{ carrier.name }}</h2>
              <p class="carrier-route">
                <span class="sr-only">Trajet :</span>
                {{ carrier.origin }} <span aria-hidden="true">→</span> {{ carrier.destination }}
              </p>
            </div>
            <div class="carrier-pill">{{ carrier.pricePerKg | number : '1.0-0' }} FCFA / kg</div>
          </div>

          <form class="order-form" (ngSubmit)="submit()">
            <section class="form-section" aria-labelledby="order-parcel">
              <h2 class="form-section-title" id="order-parcel">
                <span class="step-num">1</span>
                Détails du colis
              </h2>
              <div class="form-grid cols-2">
                <div class="field">
                  <label for="order-o">Ville d’enlèvement</label>
                  <input
                    id="order-o"
                    [(ngModel)]="originCity"
                    name="o"
                    type="text"
                    required
                    autocomplete="address-level2"
                    placeholder="Ex. Dakar"
                  />
                </div>
                <div class="field">
                  <label for="order-d">Ville de livraison</label>
                  <input
                    id="order-d"
                    [(ngModel)]="destinationCity"
                    name="d"
                    type="text"
                    required
                    autocomplete="address-level2"
                    placeholder="Ex. Paris"
                  />
                </div>
              </div>
              <div class="form-grid cols-2 parcel-extra">
                <div class="field">
                  <label for="order-w">Poids (kg)</label>
                  <input
                    id="order-w"
                    type="number"
                    [(ngModel)]="weightKg"
                    name="w"
                    required
                    min="0.1"
                    step="0.1"
                    (ngModelChange)="calc()"
                  />
                  <p class="field-hint">Poids en kilogrammes (décimales avec un point, ex. 5.5).</p>
                </div>
                <div class="field">
                  <label for="order-pt">Nature du colis</label>
                  <select id="order-pt" [(ngModel)]="packageType" name="pt">
                    <option>Colis standard</option>
                    <option>Fragile</option>
                    <option>Alimentaire</option>
                  </select>
                </div>
                <div class="field field-span">
                  <label for="order-desc">Description (optionnel)</label>
                  <textarea
                    id="order-desc"
                    [(ngModel)]="description"
                    name="desc"
                    rows="3"
                    placeholder="Contenu, dimensions, consignes…"
                  ></textarea>
                </div>
              </div>
            </section>

            <section class="form-section" aria-labelledby="order-recipient">
              <h2 class="form-section-title" id="order-recipient">
                <span class="step-num">2</span>
                Destinataire
              </h2>
              <div class="form-grid cols-2">
                <div class="field">
                  <label for="order-rn">Nom complet</label>
                  <input
                    id="order-rn"
                    [(ngModel)]="recipientName"
                    name="rn"
                    type="text"
                    required
                    autocomplete="name"
                  />
                </div>
                <div class="field">
                  <label for="order-rp">Téléphone</label>
                  <input
                    id="order-rp"
                    [(ngModel)]="recipientPhone"
                    name="rp"
                    type="tel"
                    required
                    autocomplete="tel"
                    placeholder="+221 77 123 45 67"
                  />
                </div>
                <div class="field field-span">
                  <label for="order-ra">Adresse complète de livraison</label>
                  <input
                    id="order-ra"
                    [(ngModel)]="recipientAddress"
                    name="ra"
                    type="text"
                    required
                    autocomplete="street-address"
                    placeholder="Rue, code postal, ville, pays"
                  />
                </div>
              </div>
            </section>

            <div class="summary" aria-live="polite">
              <div class="summary-row">
                <span class="summary-label">Total estimé</span>
                <span class="summary-total">{{ total | number : '1.0-0' }}&nbsp;FCFA</span>
              </div>
              <p class="muted">Transport selon poids + 5&nbsp;% de frais de service.</p>
            </div>

            @if (error) {
              <p class="err" role="alert">{{ error }}</p>
            }
            <button class="btn-submit" type="submit" [disabled]="sending">
              @if (sending) {
                Envoi en cours…
              } @else {
                Confirmer la commande
              }
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styleUrls: ['./order.component.scss'],
})
export class OrderComponent implements OnInit {
  private readonly carriersApi = inject(CarriersService);
  private readonly ordersApi = inject(OrdersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  carrier: Carrier | null = null;
  originCity = '';
  destinationCity = '';
  weightKg = 5;
  packageType = 'Colis standard';
  description = '';
  recipientName = '';
  recipientPhone = '';
  recipientAddress = '';
  total = 0;
  error = '';
  sending = false;

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('carrierId');
    if (!id) return;
    this.carriersApi.getOne(id).subscribe({
      next: (c) => {
        this.carrier = c;
        this.originCity = c.origin;
        this.destinationCity = c.destination;
        this.calc();
      },
      error: () => {
        this.error = 'Transporteur introuvable';
      },
    });
  }

  calc(): void {
    if (!this.carrier) return;
    const w = Number(this.weightKg) || 0;
    const base = this.carrier.pricePerKg * w;
    this.total = Math.round(base + base * 0.05);
  }

  submit(): void {
    if (!this.carrier) return;
    this.error = '';
    const w =
      typeof this.weightKg === 'number'
        ? this.weightKg
        : parseFloat(String(this.weightKg).replace(',', '.').replace(/\s/g, ''));
    if (!this.originCity.trim() || !this.destinationCity.trim()) {
      this.error = 'Indiquez la ville d’enlèvement et la ville de livraison.';
      return;
    }
    if (!Number.isFinite(w) || w <= 0) {
      this.error = 'Indiquez un poids valide en kg (supérieur à 0), par exemple 5 ou 5,5.';
      return;
    }
    if (!this.recipientName.trim()) {
      this.error = 'Indiquez le nom complet du destinataire.';
      return;
    }
    if (this.recipientPhone.trim().length < 5) {
      this.error = 'Le numéro de téléphone doit inclure l’indicatif (ex. +221 77 123 45 67).';
      return;
    }
    if (this.recipientAddress.trim().length < 5) {
      this.error = 'L’adresse complète est trop courte (rue, code postal, ville).';
      return;
    }
    this.sending = true;
    this.ordersApi
      .create({
        carrierId: this.carrier.id,
        originCity: this.originCity.trim(),
        destinationCity: this.destinationCity.trim(),
        weightKg: w,
        packageType: this.packageType,
        description: this.description.trim() || undefined,
        recipientName: this.recipientName.trim(),
        recipientPhone: this.recipientPhone.trim(),
        recipientAddress: this.recipientAddress.trim(),
      })
      .subscribe({
        next: (r) => {
          this.router.navigate(['/suivi'], { queryParams: { n: r.trackingNumber } });
          this.sending = false;
        },
        error: (e) => {
          this.error = readApiError(e, 'Échec de la commande');
          this.sending = false;
        },
      });
  }
}
