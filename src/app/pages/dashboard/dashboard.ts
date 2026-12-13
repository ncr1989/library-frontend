
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth';
import { Navbar } from '../../shared/navbar/navbar';

interface EmpruntUtilisateur {
  nom: string;
  prenom: string;
}

interface EmpruntOuvrage {
  titre: string;
}

interface EmpruntExemplaire {
  ouvrage?: EmpruntOuvrage | null;
}

interface EmpruntDashboard {
  id: number | string;
  dateDebut: string;
  dateFinPrevue: string;
  dateRetourEffective: string | null;
  enRetard: boolean;
  montantAmende: number;
  utilisateur?: EmpruntUtilisateur | null;
  exemplaire?: EmpruntExemplaire | null;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, Navbar],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = '/api';

  nom = '';
  role = '';
  isAdmin = false;

  stats = {
    livres: 0,
    emprunts: 0,
    utilisateurs: 0,
    retards: 0,
  };

  recentEmprunts: EmpruntDashboard[] = [];
  loading = true;

  ngOnInit(): void {
    this.nom = this.authService.getNom();
    this.role = this.authService.getRole();
    this.isAdmin = this.authService.isAdmin();

    this.loadStats();
  }

  loadStats(): void {
    this.loading = true;

    // Total number of books
    this.http.get<unknown[]>(`${this.apiUrl}/livres`).subscribe({
      next: (data) => {
        this.stats.livres = data.length;
      },
      error: () => {
        this.stats.livres = 0;
      },
    });

    if (this.isAdmin) {
      // Administrator statistics
      this.http.get<EmpruntDashboard[]>(`${this.apiUrl}/emprunts`).subscribe({
        next: (data) => {
          this.stats.emprunts = data.length;
          this.stats.retards = data.filter((emprunt) => emprunt.enRetard).length;
          this.recentEmprunts = data.slice(0, 5);

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
        },
      });

      // Total number of users
      this.http.get<unknown[]>(`${this.apiUrl}/utilisateurs`).subscribe({
        next: (data) => {
          this.stats.utilisateurs = data.length;
        },
        error: () => {
          this.stats.utilisateurs = 0;
        },
      });
    } else {
      // Statistics for the connected user
      const userId = this.authService.getUserId();

      this.http
        .get<EmpruntDashboard[]>(
          `${this.apiUrl}/emprunts/utilisateur/${userId}`
        )
        .subscribe({
          next: (data) => {
            this.stats.emprunts = data.filter(
              (emprunt) => !emprunt.dateRetourEffective
            ).length;

            this.stats.retards = data.filter(
              (emprunt) => emprunt.enRetard
            ).length;

            this.recentEmprunts = data.slice(0, 5);

            this.loading = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.loading = false;
          },
        });
    }
  }

  logout(): void {
    this.authService.logout();
  }

  getRoleBadge(): string {
    switch (this.role) {
      case 'ADMIN':
        return 'bg-danger';

      case 'ENSEIGNANT':
        return 'bg-warning text-dark';

      case 'ETUDIANT':
        return 'bg-primary';

      default:
        return 'bg-secondary';
    }
  }

  getRoleLabel(): string {
    switch (this.role) {
      case 'ADMIN':
        return 'Bibliothécaire';

      case 'ENSEIGNANT':
        return 'Enseignant';

      case 'ETUDIANT':
        return 'Étudiant';

      default:
        return this.role;
    }
  }
}
