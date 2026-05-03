import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminPortalService, type AdminCarrier } from '../services/admin-portal.service';

@Component({
  selector: 'app-admin-carriers',
  imports: [FormsModule, RouterLink, DecimalPipe],
  template: `
    <div class="page">
      <p><a routerLink="/admin">← Admin</a></p>
      <h1>Transporteurs</h1>
      @if (loading) {
        <p>Chargement…</p>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Trajet</th>
              <th>Prix / kg</th>
              <th>Compte lié</th>
              <th>Tél. propriétaire</th>
              <th>Actif</th>
            </tr>
          </thead>
          <tbody>
            @for (c of rows; track c.id) {
              <tr>
                <td>{{ c.name }}</td>
                <td>{{ c.origin }} → {{ c.destination }}</td>
                <td>{{ c.pricePerKg | number : '1.0-0' }}</td>
                <td>{{ c.ownerEmail || '—' }}</td>
                <td>
                  @if (c.ownerPhone) {
                    <span class="phone">{{ c.ownerPhone }}</span>
                  } @else {
                    <span class="na">—</span>
                  }
                </td>
                <td>
                  <input type="checkbox" [ngModel]="c.active" (ngModelChange)="toggle(c, $event)" />
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .page {
      max-width: 1000px;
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
      font-size: 0.85rem;
    }
    th,
    td {
      padding: 0.55rem 0.65rem;
      border-bottom: 1px solid var(--border);
      text-align: left;
    }
    th {
      background: #f4faf7;
      font-size: 0.7rem;
      text-transform: uppercase;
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
export class AdminCarriersComponent implements OnInit {
  private readonly api = inject(AdminPortalService);
  rows: AdminCarrier[] = [];
  loading = true;

  ngOnInit(): void {
    this.api.carriers().subscribe((list) => {
      this.rows = list;
      this.loading = false;
    });
  }

  toggle(c: AdminCarrier, active: boolean): void {
    this.api.patchCarrier(c.id, { active }).subscribe({
      next: () => {
        c.active = active;
      },
      error: () => {
        c.active = !active;
      },
    });
  }
}
