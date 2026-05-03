import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="home">
      <section class="hero" aria-labelledby="home-title">
        <div class="hero-bg" aria-hidden="true"></div>
        <div class="hero-content">
          <p class="badge">🚛 Plateforme GP — Sénégal & diaspora</p>
          <h1 id="home-title">
            Trouvez le <span class="hl">transporteur idéal</span>
            <br class="br-sm" />
            pour vos colis
          </h1>
          <p class="hero-lead">
            Comparez les tarifs au kilo, choisissez un profil vérifié et suivez chaque étape jusqu’à la livraison.
          </p>

          @if (!auth.token()) {
            <div class="guest-block">
              <div class="cta-pair">
                <a routerLink="/inscription" class="btn btn-primary">Créer un compte</a>
                <a routerLink="/connexion" class="btn btn-ghost">Se connecter</a>
              </div>
              <p class="guest-hint">Inscription gratuite · Client ou transporteur</p>
            </div>
          } @else if (canSearchDestinations()) {
            <div class="search-card" role="search">
              <p class="search-title">Où expédiez-vous ?</p>
              <div class="search-grid">
                <div class="field">
                  <label for="dest">Destination</label>
                  <input
                    id="dest"
                    type="text"
                    [(ngModel)]="destination"
                    (keydown.enter)="search()"
                    placeholder="Ex. Paris, Lyon, Bruxelles…"
                    autocomplete="off"
                  />
                </div>
                <div class="field field-btn">
                  <span class="fake-label" aria-hidden="true">&nbsp;</span>
                  <button type="button" class="btn btn-search" (click)="search()">
                    <span class="icon" aria-hidden="true">🔍</span>
                    Rechercher
                  </button>
                </div>
              </div>
            </div>
          } @else {
            <div class="role-panel">
              <div class="role-icon" aria-hidden="true">🚚</div>
              <div class="role-text">
                <strong>Espace transporteur</strong>
                <p>
                  Gérez les commandes sur votre profil GP, ajustez tarifs et trajet depuis votre tableau de bord.
                </p>
                <a routerLink="/transporteur" class="link-arrow">Ouvrir mon espace</a>
              </div>
            </div>
          }
        </div>
      </section>

      <section class="stats" aria-label="Chiffres clés">
        <div class="stat">
          <span class="num">127</span>
          <span class="lab">Profils actifs</span>
        </div>
        <div class="stat">
          <span class="num">3&nbsp;400+</span>
          <span class="lab">Livraisons</span>
        </div>
        <div class="stat">
          <span class="num">98&nbsp;%</span>
          <span class="lab">Satisfaction</span>
        </div>
        <div class="stat">
          <span class="num">48h</span>
          <span class="lab">Délai moyen</span>
        </div>
      </section>

      <section class="features">
        <h2 class="section-title">Une expérience simple, de l’envoi au suivi</h2>
        <p class="section-sub">Pensé pour la diaspora et les expéditeurs au Sénégal</p>
        <div class="feature-grid">
          <article class="feature">
            <div class="f-icon">💰</div>
            <h3>Prix transparents</h3>
            <p>Tarif au kilo affiché avant de commander, frais de plateforme clairs.</p>
          </article>
          <article class="feature">
            <div class="f-icon">📦</div>
            <h3>Commande guidée</h3>
            <p>Colis, destinataire et parcours : tout est centralisé sur une seule fiche.</p>
          </article>
          <article class="feature">
            <div class="f-icon">📍</div>
            <h3>Suivi en direct</h3>
            <p>Numéro de suivi, étapes et prochaine étape : vous savez où en est l’envoi.</p>
          </article>
        </div>
      </section>

      @if (auth.token() && auth.user()?.role === 'admin') {
        <div class="admin-note">
          <span class="dot" aria-hidden="true"></span>
          Compte <strong>administrateur</strong> — accès à la
          <a routerLink="/admin">console d’administration</a>
        </div>
      }
    </div>
  `,
})
export class HomeComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  destination = '';

  canSearchDestinations(): boolean {
    const r = this.auth.user()?.role;
    return r === 'client' || r === 'admin';
  }

  search(): void {
    this.router.navigate(['/transporteurs'], {
      queryParams: { destination: this.destination || undefined },
    });
  }
}
