import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { readApiError } from '../core/api-error';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="wrap">
      <h1>Inscription</h1>
      <form (ngSubmit)="submit()">
        <label>Rôle</label>
        <select [(ngModel)]="role" name="role">
          <option value="client">Client</option>
          <option value="carrier">Transporteur</option>
        </select>
        <label>Nom complet</label>
        <input [(ngModel)]="name" name="name" required />
        <label>Email</label>
        <input type="email" [(ngModel)]="email" name="email" required autocomplete="email" />
        <label for="reg-password">Mot de passe (min. 8 caractères)</label>
        <div class="pw-wrap">
          <input
            id="reg-password"
            [type]="showPassword ? 'text' : 'password'"
            [(ngModel)]="password"
            name="password"
            required
            minlength="8"
            autocomplete="new-password"
          />
          <button
            type="button"
            class="toggle-pw"
            (click)="showPassword = !showPassword"
            [attr.aria-label]="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            [attr.aria-pressed]="showPassword"
          >
            @if (showPassword) {
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            }
          </button>
        </div>
        @if (role === 'carrier') {
          <label for="reg-phone">Téléphone professionnel</label>
          <input
            id="reg-phone"
            type="tel"
            [(ngModel)]="phone"
            name="phone"
            [required]="role === 'carrier'"
            autocomplete="tel"
            placeholder="+221 77 123 45 67"
          />
          <p class="hint">Indicatif pays inclus. Ce numéro est transmis uniquement à l’équipe pour la gestion du compte ; il n’apparaît pas sur l’annuaire client.</p>
        }
        @if (error) {
          <p class="err">{{ error }}</p>
        }
        <button class="primary" type="submit" [disabled]="loading">Créer mon compte</button>
      </form>
      <p class="muted">Déjà inscrit ? <a routerLink="/connexion">Connexion</a></p>
    </div>
  `,
  styles: `
    .wrap {
      max-width: 400px;
      margin: 2rem auto;
      padding: 0 1rem;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-top: 1rem;
    }
    label {
      font-weight: 600;
      font-size: 0.85rem;
    }
    input,
    select {
      padding: 0.6rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    .pw-wrap {
      position: relative;
    }
    .pw-wrap input {
      width: 100%;
      padding-right: 2.75rem;
      box-sizing: border-box;
    }
    .toggle-pw {
      position: absolute;
      right: 0.3rem;
      top: 50%;
      transform: translateY(-50%);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 2.25rem;
      height: 2.25rem;
      padding: 0;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: var(--muted, #8aa8a0);
      cursor: pointer;
    }
    .toggle-pw:hover {
      color: var(--text, #1a2b25);
      background: rgba(15, 110, 86, 0.08);
    }
    .toggle-pw:focus-visible {
      outline: 2px solid var(--green, #1d9e75);
      outline-offset: 2px;
    }
    .primary {
      margin-top: 0.5rem;
      background: var(--green);
      color: #fff;
      border: none;
      padding: 0.75rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .err {
      color: #c0392b;
      font-size: 0.9rem;
    }
    .muted {
      margin-top: 1rem;
      color: var(--muted);
      font-size: 0.9rem;
    }
    .hint {
      margin: -0.15rem 0 0;
      font-size: 0.75rem;
      color: var(--muted);
      line-height: 1.4;
    }
  `,
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  role: 'client' | 'carrier' = 'client';
  name = '';
  email = '';
  password = '';
  showPassword = false;
  phone = '';
  error = '';
  loading = false;

  submit(): void {
    this.error = '';
    if (this.password.length < 8) {
      this.error = 'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }
    if (this.role === 'carrier') {
      if (this.phone.trim().length < 8) {
        this.error = 'Indiquez un numéro de téléphone joignable (min. 8 caractères, indicatif inclus).';
        return;
      }
    }
    this.loading = true;
    this.auth
      .register({
        email: this.email.trim(),
        password: this.password,
        name: this.name.trim(),
        role: this.role,
        ...(this.role === 'carrier' ? { phone: this.phone.trim() } : {}),
      })
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/');
          this.loading = false;
        },
        error: (e) => {
          this.error = readApiError(e, "Impossible de créer le compte");
          this.loading = false;
        },
      });
  }
}
