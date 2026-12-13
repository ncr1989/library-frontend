import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
    canActivate: [authGuard],
  },
  {
    path: 'admin/users',
    loadComponent: () =>
      import('./pages/admin/users/users').then((m) => m.Users),
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'admin/ouvrages',
    loadComponent: () =>
      import('./pages/admin/ouvrages/ouvrages').then((m) => m.Ouvrages),
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'admin/emprunts',
    loadComponent: () =>
      import('./pages/admin/emprunts/emprunts').then((m) => m.Emprunts),
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'user/mes-emprunts',
    loadComponent: () =>
      import('./pages/user/mes-emprunts/mes-emprunts').then(
        (m) => m.MesEmprunts,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'profil',
    loadComponent: () =>
      import('./pages/profil/profil').then((m) => m.Profil),
    canActivate: [authGuard],
  },
  {
    path: 'user/recherche',
    loadComponent: () =>
      import('./pages/user/recherche/recherche').then((m) => m.Recherche),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];