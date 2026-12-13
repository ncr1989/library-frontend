
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

interface LoginResponse {
  token: string;
  role: string;
  nom: string;
  prenom: string;
  id: string | number;
  caution: string | number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = '/api/auth';

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap((response) => {
          localStorage.setItem('token', response.token);
          localStorage.setItem('role', response.role);
          localStorage.setItem('nom', response.nom);
          localStorage.setItem('prenom', response.prenom);
          localStorage.setItem('userId', String(response.id));
          localStorage.setItem('caution', String(response.caution));
        })
      );
  }

  logout(): void {
    localStorage.clear();
    void this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  getRole(): string {
    return localStorage.getItem('role') || '';
  }

  isAdmin(): boolean {
    return this.getRole() === 'ADMIN';
  }

  getNom(): string {
    return localStorage.getItem('nom') || '';
  }

  getUserId(): string {
    return localStorage.getItem('userId') || '';
  }

  getCaution(): number {
    return parseFloat(localStorage.getItem('caution') || '0');
  }
}
