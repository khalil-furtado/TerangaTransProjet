import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { readApiError } from '../core/api-error';
import { AppointmentsService, type Appointment } from '../services/appointments.service';

const SLOTS = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

@Component({
  selector: 'app-appointments',
  imports: [FormsModule, DatePipe],
  template: `
    <div class="page">
      <h1>Rendez-vous</h1>
      <div class="grid">
        <form class="card" (ngSubmit)="book()">
          <h2>Prendre un rendez-vous</h2>
          <label>Date</label>
          <input type="date" [(ngModel)]="dateStr" name="dt" required />
          <label>Créneau</label>
          <select [(ngModel)]="slotTime" name="sl">
            @for (s of slots; track s) {
              <option [value]="s">{{ s }}</option>
            }
          </select>
          <label>Type</label>
          <select [(ngModel)]="type" name="ty">
            <option value="pickup">Enlèvement</option>
            <option value="delivery">Livraison</option>
          </select>
          @if (msg) {
            <p [class]="msgOk ? 'ok' : 'err'">{{ msg }}</p>
          }
          <button class="primary" type="submit" [disabled]="booking">Confirmer</button>
        </form>
        <div>
          <h2>Mes rendez-vous</h2>
          @if (loading) {
            <p>Chargement…</p>
          } @else if (!list.length) {
            <p class="muted">Aucun rendez-vous.</p>
          } @else {
            <ul class="list">
              @for (a of list; track a.id) {
                <li class="card">
                  <strong>{{ a.type === 'pickup' ? 'Enlèvement' : 'Livraison' }}</strong>
                  <div>{{ a.atIso | date : 'mediumDate' }} — {{ a.slotTime }}</div>
                  <div class="muted">{{ a.carrierName || 'Transporteur à confirmer' }}</div>
                  <span class="pill">{{ a.status }}</span>
                </li>
              }
            </ul>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .page {
      max-width: 960px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
    @media (max-width: 768px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1rem 1.25rem;
      margin-bottom: 0.75rem;
    }
    form {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    h2 {
      font-size: 1rem;
      margin-bottom: 0.5rem;
    }
    label {
      font-size: 0.8rem;
      font-weight: 600;
    }
    input,
    select {
      padding: 0.5rem;
      border-radius: 8px;
      border: 1px solid var(--border);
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
    .list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .pill {
      font-size: 0.75rem;
      background: #e1f5ee;
      color: #0f6e56;
      padding: 0.15rem 0.5rem;
      border-radius: 6px;
    }
    .muted {
      color: var(--muted);
      font-size: 0.85rem;
    }
    .ok {
      color: #0f6e56;
    }
    .err {
      color: #c0392b;
    }
  `,
})
export class AppointmentsComponent implements OnInit {
  private readonly api = inject(AppointmentsService);

  readonly slots = SLOTS;
  dateStr = new Date().toISOString().slice(0, 10);
  slotTime = SLOTS[0];
  type: 'pickup' | 'delivery' = 'pickup';
  list: Appointment[] = [];
  loading = false;
  booking = false;
  msg = '';
  msgOk = false;

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading = true;
    this.api.mine().subscribe({
      next: (rows) => {
        this.list = rows;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  book(): void {
    this.msg = '';
    const d = new Date(this.dateStr + 'T12:00:00.000Z');
    if (Number.isNaN(d.getTime())) {
      this.msg = 'Date invalide';
      this.msgOk = false;
      return;
    }
    this.booking = true;
    this.api
      .create({
        atIso: d.toISOString(),
        slotTime: this.slotTime,
        type: this.type,
      })
      .subscribe({
        next: () => {
          this.msg = 'Rendez-vous enregistré.';
          this.msgOk = true;
          this.booking = false;
          this.refresh();
        },
        error: (e) => {
          this.msg = readApiError(e, 'Enregistrement du rendez-vous impossible.');
          this.msgOk = false;
          this.booking = false;
        },
      });
  }
}
