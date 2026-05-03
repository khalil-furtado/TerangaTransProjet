import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export type User = { id: string; email: string; name: string; role: 'client' | 'carrier' | 'admin' };

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'tt_token';
  private readonly USER_KEY = 'tt_user';

  readonly user = signal<User | null>(null);
  readonly token = signal<string | null>(null);

  constructor(private readonly http: HttpClient) {
    const t = localStorage.getItem(this.TOKEN_KEY);
    const u = localStorage.getItem(this.USER_KEY);
    if (t && u) {
      try {
        this.token.set(t);
        this.user.set(JSON.parse(u) as User);
      } catch {
        this.clear();
      }
    }
  }

  login(email: string, password: string): Observable<{ token: string; user: User }> {
    return this.http
      .post<{ token: string; user: User }>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap((r) => this.persist(r.token, r.user)));
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(`${environment.apiUrl}/auth/me`);
  }

  /** Met à jour email et/ou mot de passe ; renvoie un nouveau jeton si succès. */
  updateProfile(body: {
    email: string;
    currentPassword: string;
    newPassword?: string;
  }): Observable<{ token: string; user: User }> {
    return this.http
      .post<{ token: string; user: User }>(`${environment.apiUrl}/auth/me/update`, body)
      .pipe(tap((r) => this.persist(r.token, r.user)));
  }

  register(body: {
    email: string;
    password: string;
    name: string;
    role: 'client' | 'carrier';
    /** Transmis uniquement pour les transporteurs ; jamais renvoyé par l’API dans l’objet user. */
    phone?: string;
  }): Observable<{ token: string; user: User }> {
    return this.http
      .post<{ token: string; user: User }>(`${environment.apiUrl}/auth/register`, body)
      .pipe(tap((r) => this.persist(r.token, r.user)));
  }

  logout(): void {
    this.clear();
  }

  private persist(token: string, user: User): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.token.set(token);
    this.user.set(user);
  }

  private clear(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.token.set(null);
    this.user.set(null);
  }
}
