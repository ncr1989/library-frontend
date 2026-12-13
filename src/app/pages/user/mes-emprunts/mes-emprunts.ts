import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';
import { Navbar } from '../../../shared/navbar/navbar';

interface EmpruntUtilisateur {
  nom: string;
  prenom: string;
}

interface EmpruntOuvrage {
  titre: string;
}

interface EmpruntExemplaire {
  titre?: string;
  ouvrage?: EmpruntOuvrage | null;
}

interface Emprunt {
  id: number;
  dateDebut: string;
  dateFinPrevue: string;
  dateRetourEffective: string | null;
  enRetard: boolean;
  montantAmende: number;
  utilisateur: EmpruntUtilisateur | null;
  exemplaire: EmpruntExemplaire | null;
}

interface UtilisateurCaution {
  caution?: number | null;
}

@Component({
  selector: 'app-mes-emprunts',
  standalone: true,
  imports: [CommonModule, RouterModule, Navbar],
  templateUrl: './mes-emprunts.html',
  styleUrl: './mes-emprunts.css',
})
export class MesEmprunts implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = '/api';

  emprunts: Emprunt[] = [];
  loading = false;
  errorMessage = '';
  userCaution = 0;

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadEmprunts();
  }

  loadCurrentUser(): void {
    const userId = this.authService.getUserId();

    this.http
      .get<UtilisateurCaution>(`${this.apiUrl}/utilisateurs/${userId}`)
      .subscribe({
        next: (user) => {
          this.userCaution = user.caution ?? 0;
          this.cdr.detectChanges();
        },
      });
  }

  loadEmprunts(): void {
    this.loading = true;
    this.errorMessage = '';

    const userId = this.authService.getUserId();

    this.http
      .get<Emprunt[]>(`${this.apiUrl}/emprunts/utilisateur/${userId}`)
      .subscribe({
        next: (data) => {
          this.emprunts = data;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Erreur lors du chargement de vos emprunts.';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  getTitre(emprunt: Pick<Emprunt, 'exemplaire'>): string {
    if (emprunt.exemplaire?.ouvrage?.titre) {
      return emprunt.exemplaire.ouvrage.titre;
    }

    if (emprunt.exemplaire?.titre) {
      return emprunt.exemplaire.titre;
    }

    return '—';
  }

  getStatutLabel(
  emprunt: Pick<Emprunt, 'enRetard' | 'dateRetourEffective'>
): string {
    if (emprunt.enRetard) return 'En retard';
    if (emprunt.dateRetourEffective) return 'Retourné';
    return 'En cours';
  }

  getStatutBadge(
  emprunt: Pick<Emprunt, 'enRetard' | 'dateRetourEffective'>
): string {
    if (emprunt.enRetard) return 'bg-danger';
    if (emprunt.dateRetourEffective) return 'bg-success';
    return 'bg-primary';
  }

  get empruntsEnCours(): number {
    return this.emprunts.filter((emprunt) => !emprunt.dateRetourEffective).length;
  }

  get empruntsEnRetard(): number {
    return this.emprunts.filter((emprunt) => emprunt.enRetard).length;
  }

  get amendesPendantes(): number {
    return this.emprunts
      .filter((emprunt) => emprunt.enRetard && !emprunt.dateRetourEffective)
      .reduce((total, emprunt) => total + (emprunt.montantAmende || 0), 0);
  }
}