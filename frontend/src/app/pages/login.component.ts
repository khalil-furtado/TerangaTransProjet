import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { readApiError } from '../core/api-error';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="wrap">
      <h1>Connexion</h1>
      <form (ngSubmit)="submit()">
        <label for="login-email">Email</label>
        <input id="login-email" type="email" [(ngModel)]="email" name="email" required autocomplete="email" />
        <label for="login-password">Mot de passe</label>
        <div class="pw-wrap">
          <input
            id="login-password"
            [type]="showPassword ? 'text' : 'password'"
            [(ngModel)]="password"
            name="password"
            required
            autocomplete="current-password"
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
        @if (error) {
          <p class="err">{{ error }}</p>
        }
        <button class="primary" type="submit" [disabled]="loading">Se connecter</button>
      </form>
      <p class="muted">Pas de compte ? <a routerLink="/inscription">S'inscrire</a></p>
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
    input {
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
    .primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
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
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  showPassword = false;
  error = '';
  loading = false;

  submit(): void {
    this.error = '';
    this.loading = true;
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading = false;
        const r = this.route.snapshot.queryParamMap.get('redirect');
        const target = r && r.startsWith('/') ? r : '/';
        const user = this.auth.user();
        const wantsAdmin = target === '/admin' || target.startsWith('/admin/');
        if (wantsAdmin && user?.role !== 'admin') {
          void this.router.navigate(['/'], { queryParams: { acces: 'refuse' }, replaceUrl: true });
          return;
        }
        void this.router.navigateByUrl(target);
      },
      error: (e) => {
        this.error = readApiError(e, 'Échec de la connexion');
        this.loading = false;
      },
    });
  }
}
