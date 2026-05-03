import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPortalService, type AdminUser } from '../services/admin-portal.service';

@Component({
  selector: 'app-admin-users',
  imports: [RouterLink, DatePipe],
  template: `
    <div class="page">
      <p><a routerLink="/admin">← Admin</a></p>
      <h1>Utilisateurs</h1>
      @if (loading) {
        <p>Chargement…</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Téléphone</th>
              <th>Rôle</th>
              <th>Créé</th>
            </tr>
          </thead>
          <tbody>
            @for (u of rows; track u.id) {
              <tr>
                <td>{{ u.name }}</td>
                <td>{{ u.email }}</td>
                <td>
                  @if (u.role === 'carrier' && u.phone) {
                    <span class="phone">{{ u.phone }}</span>
                  } @else {
                    <span class="na">—</span>
                  }
                </td>
                <td><span class="pill">{{ u.role }}</span></td>
                <td>{{ u.createdAt | date : 'short' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 960px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      font-size: 0.9rem;
    }
    th,
    td {
      padding: 0.6rem 0.75rem;
      border-bottom: 1px solid var(--border);
      text-align: left;
    }
    th {
      background: #f4faf7;
      font-size: 0.75rem;
      text-transform: uppercase;
    }
    .pill {
      text-transform: capitalize;
      background: #e6f1fb;
      color: #185fa5;
      padding: 0.15rem 0.45rem;
      border-radius: 6px;
      font-size: 0.8rem;
    }
    a {
      color: var(--green);
      font-weight: 600;
    }
    .phone {
      font-family: ui-monospace, system-ui, monospace;
      font-size: 0.88rem;
    }
    .na {
      color: var(--muted);
    }
  `,
})
export class AdminUsersComponent implements OnInit {
  private readonly api = inject(AdminPortalService);
  rows: AdminUser[] = [];
  loading = true;

  ngOnInit(): void {
    this.api.users().subscribe((list) => {
      this.rows = list;
      this.loading = false;
    });
  }
}
