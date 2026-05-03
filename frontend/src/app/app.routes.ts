import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'connexion',
    loadComponent: () => import('./pages/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'inscription',
    loadComponent: () => import('./pages/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'compte',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/account.component').then((m) => m.AccountComponent),
  },
  {
    path: 'transporteurs',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/carriers.component').then((m) => m.CarriersComponent),
  },
  {
    path: 'commandes',
    canActivate: [authGuard, roleGuard(['client', 'admin'])],
    loadComponent: () => import('./pages/order.component').then((m) => m.OrderComponent),
  },
  /* Alias historique : mêmes garde-fous et même écran que /commandes */
  {
    path: 'commande',
    canActivate: [authGuard, roleGuard(['client', 'admin'])],
    loadComponent: () => import('./pages/order.component').then((m) => m.OrderComponent),
  },
  {
    path: 'rendez-vous',
    canActivate: [authGuard, roleGuard(['client', 'admin'])],
    loadComponent: () => import('./pages/appointments.component').then((m) => m.AppointmentsComponent),
  },
  {
    path: 'suivi',
    canActivate: [authGuard, roleGuard(['client', 'carrier', 'admin'])],
    loadComponent: () => import('./pages/tracking.component').then((m) => m.TrackingComponent),
  },
  {
    path: 'transporteur',
    canActivate: [authGuard, roleGuard(['carrier'])],
    loadComponent: () => import('./pages/carrier-dashboard.component').then((m) => m.CarrierDashboardComponent),
  },
  {
    path: 'transporteur/commandes',
    canActivate: [authGuard, roleGuard(['carrier'])],
    loadComponent: () => import('./pages/carrier-orders.component').then((m) => m.CarrierOrdersComponent),
  },
  {
    path: 'transporteur/profil',
    canActivate: [authGuard, roleGuard(['carrier'])],
    loadComponent: () => import('./pages/carrier-profile.component').then((m) => m.CarrierProfileComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin'])],
    loadComponent: () => import('./pages/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
  },
  {
    path: 'admin/utilisateurs',
    canActivate: [authGuard, roleGuard(['admin'])],
    loadComponent: () => import('./pages/admin-users.component').then((m) => m.AdminUsersComponent),
  },
  {
    path: 'admin/transporteurs',
    canActivate: [authGuard, roleGuard(['admin'])],
    loadComponent: () => import('./pages/admin-carriers.component').then((m) => m.AdminCarriersComponent),
  },
  {
    path: 'admin/commandes',
    canActivate: [authGuard, roleGuard(['admin'])],
    loadComponent: () => import('./pages/admin-orders.component').then((m) => m.AdminOrdersComponent),
  },
  { path: '**', redirectTo: '' },
];
