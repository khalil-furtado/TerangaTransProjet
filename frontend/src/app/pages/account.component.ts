import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { readApiError } from '../core/api-error';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="wrap">
      <h1>Mon compte</h1>
      <p class="lead">Modifiez votre adresse e-mail et/ou votre mot de passe. Le mot de passe actuel est toujours requis.</p>
      @if (loadingProfile) {
        <p class="muted">Chargement…</p>
      } @else {
        <form (ngSubmit)="submit()">
          <label for="acc-name">Nom</label>
          <input id="acc-name" type="text" [value]="name" disabled title="Contactez l’admin pour changer le nom affiché." />
          <p class="hint">Le nom affiché ne peut pas être modifié ici.</p>
          <label for="acc-email">Adresse e-mail</label>
          <input id="acc-email" type="email" [(ngModel)]="email" name="email" required autocomplete="email" />
          <label for="acc-current">Mot de passe actuel</label>
          <div class="pw-wrap">
            <input
              id="acc-current"
              [type]="showCurrent ? 'text' : 'password'"
              [(ngModel)]="currentPassword"
              name="cur"
              required
              autocomplete="current-password"
            />
            <button
              type="button"
              class="toggle-pw"
              (click)="showCurrent = !showCurrent"
              [attr.aria-label]="showCurrent ? 'Masquer le mot de passe actuel' : 'Afficher le mot de passe actuel'"
            >
              @if (showCurrent) {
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
          <h2 class="sub">Nouveau mot de passe <span class="opt">(optionnel)</span></h2>
          <label for="acc-new1">Nouveau mot de passe</label>
          <div class="pw-wrap">
            <input
              id="acc-new1"
              [type]="showNew ? 'text' : 'password'"
              [(ngModel)]="newPassword"
              name="n1"
              autocomplete="new-password"
            />
            <button
              type="button"
              class="toggle-pw"
              (click)="showNew = !showNew"
              [attr.aria-label]="showNew ? 'Masquer le nouveau mot de passe' : 'Afficher le nouveau mot de passe'"
            >
              @if (showNew) {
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
          <label for="acc-new2">Confirmer le nouveau mot de passe</label>
          <input
            id="acc-new2"
            [type]="showNew ? 'text' : 'password'"
            [(ngModel)]="newPassword2"
            name="n2"
            autocomplete="new-password"
          />
          @if (ok) {
            <p class="ok" role="status">{{ ok }}</p>
          }
          @if (error) {
            <p class="err" role="alert">{{ error }}</p>
          }
          <button class="primary" type="submit" [disabled]="sending">Enregistrer les modifications</button>
        </form>
      }
      <p class="muted"><a routerLink="/">← Retour à l’accueil</a></p>
    </div>
  `,
  styles: `
    .wrap {
      max-width: 440px;
      margin: 2rem auto;
      padding: 0 1rem 3rem;
    }
    h1 {
      font-family: var(--font-display);
      margin-bottom: 0.35rem;
    }
    .lead {
      color: var(--text2);
      font-size: 0.95rem;
      line-height: 1.5;
      margin: 0 0 1.25rem;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .sub {
      font-size: 0.95rem;
      margin: 1rem 0 0.15rem;
      font-weight: 700;
      font-family: var(--font-display);
    }
    .opt {
      font-weight: 500;
      color: var(--muted);
      font-size: 0.85rem;
    }
    label {
      font-weight: 600;
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }
    input {
      padding: 0.6rem 0.75rem;
      border-radius: 8px;
      border: 1px solid var(--border);
    }
    input:disabled {
      background: #f0f4f2;
      color: var(--text2);
    }
    .hint {
      font-size: 0.75rem;
      color: var(--muted);
      margin: -0.2rem 0 0.35rem;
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
      color: var(--muted);
      cursor: pointer;
    }
    .toggle-pw:hover {
      color: var(--text);
      background: rgba(15, 110, 86, 0.08);
    }
    .primary {
      margin-top: 0.75rem;
      background: var(--green);
      color: #fff;
      border: none;
      padding: 0.75rem;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
    }
    .primary:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
    .err {
      color: #a33025;
      font-size: 0.9rem;
      margin: 0;
    }
    .ok {
      color: var(--green-dark);
      font-size: 0.9rem;
      margin: 0;
      font-weight: 600;
    }
    .muted {
      margin-top: 1.25rem;
      font-size: 0.9rem;
    }
    .muted a {
      color: var(--green);
      font-weight: 600;
    }
  `,
})
export class AccountComponent implements OnInit {
  private readonly auth = inject(AuthService);

  name = '';
  email = '';
  currentPassword = '';
  newPassword = '';
  newPassword2 = '';
  showCurrent = false;
  showNew = false;
  loadingProfile = true;
  sending = false;
  error = '';
  ok = '';

  ngOnInit(): void {
    this.auth
      .getProfile()
      .pipe(take(1))
      .subscribe({
      next: (u) => {
        this.name = u.name;
        this.email = u.email;
        this.loadingProfile = false;
      },
      error: () => {
        const u = this.auth.user();
        this.name = u?.name ?? '';
        this.email = u?.email ?? '';
        this.loadingProfile = false;
      },
    });
  }

  submit(): void {
    this.error = '';
    this.ok = '';
    const em = this.email.trim().toLowerCase();
    if (!em) {
      this.error = 'Indiquez une adresse e-mail valide.';
      return;
    }
    if (!this.currentPassword) {
      this.error = 'Saisissez votre mot de passe actuel.';
      return;
    }
    const np = this.newPassword.trim();
    const np2 = this.newPassword2.trim();
    if (np || np2) {
      if (np.length < 8) {
        this.error = 'Le nouveau mot de passe doit contenir au moins 8 caractères.';
        return;
      }
      if (np !== np2) {
        this.error = 'La confirmation du nouveau mot de passe ne correspond pas.';
        return;
      }
    }
    this.sending = true;
    const body: { email: string; currentPassword: string; newPassword?: string } = {
      email: em,
      currentPassword: this.currentPassword,
    };
    if (np.length >= 8) body.newPassword = np;
    this.auth.updateProfile(body).subscribe({
      next: () => {
        this.sending = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.newPassword2 = '';
        const u = this.auth.user();
        if (u) this.email = u.email;
        this.ok = 'Modifications enregistrées. Votre session a été mise à jour.';
      },
      error: (e) => {
        this.error = readApiError(e, 'Impossible d’enregistrer les modifications.');
        this.sending = false;
      },
    });
  }
}
