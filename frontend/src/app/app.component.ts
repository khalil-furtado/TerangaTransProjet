import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Affiché après redirection (rôle insuffisant pour /admin, etc.). */
  readonly showAccessRefused = signal(false);

  constructor() {
    const sync = () => {
      const tree = this.router.parseUrl(this.router.url);
      this.showAccessRefused.set(tree.queryParams['acces'] === 'refuse');
    };
    sync();
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(sync);
  }

  dismissAccessBanner(): void {
    this.showAccessRefused.set(false);
    void this.router.navigate(['/'], { queryParams: { acces: null }, replaceUrl: true });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/']);
  }
}
