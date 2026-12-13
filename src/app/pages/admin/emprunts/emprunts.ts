
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
  ouvrage: EmpruntOuvrage | null;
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

@Component({
  selector: 'app-emprunts',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Navbar],
  templateUrl: './emprunts.html',
  styleUrl: './emprunts.css',
})
export class Emprunts implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  // Use the same-origin API proxy configured in Nginx and ng serve.
  private readonly apiUrl = '/api';

  emprunts: Emprunt[] = [];
  filtered: Emprunt[] = [];
  loading = false;
  selectedStatut = '';
  successMessage = '';
  errorMessage = '';

  showRetourModal = false;
  selectedEmprunt: Emprunt | null = null;
  retourLoading = false;

  ngOnInit(): void {
    this.loadEmprunts();
  }

  loadEmprunts(): void {
    this.loading = true;

    this.http.get<Emprunt[]>(`${this.apiUrl}/emprunts`).subscribe({
      next: (data) => {
        this.emprunts = data;
        this.applyFilter();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erreur de chargement.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  applyFilter(): void {
    this.filtered = this.emprunts.filter((e) => {
      if (!this.selectedStatut) return true;
      if (this.selectedStatut === 'RETARD') return e.enRetard;
      if (this.selectedStatut === 'RETOURNE') {
        return !!e.dateRetourEffective;
      }
      if (this.selectedStatut === 'ENCOURS') {
        return !e.dateRetourEffective && !e.enRetard;
      }
      return true;
    });
  }

  getStatutLabel(e: Emprunt): string {
    if (e.enRetard) return 'En retard';
    if (e.dateRetourEffective) return 'Retourné';
    return 'En cours';
  }

  getStatutBadge(e: Emprunt): string {
    if (e.enRetard) return 'bg-danger';
    if (e.dateRetourEffective) return 'bg-success';
    return 'bg-primary';
  }

  getTitre(e: Emprunt | null): string {
    return e?.exemplaire?.ouvrage?.titre || '—';
  }

  openRetour(e: Emprunt): void {
    this.selectedEmprunt = e;
    this.showRetourModal = true;
    this.errorMessage = '';
  }

  closeRetourModal(): void {
    this.showRetourModal = false;
    this.selectedEmprunt = null;
  }

  confirmerRetour(): void {
    const emprunt = this.selectedEmprunt;

    if (!emprunt) return;

    this.retourLoading = true;

    this.http
      .post<Emprunt>(
        `${this.apiUrl}/emprunts/${emprunt.id}/retour`,
        null
      )
      .subscribe({
        next: (updated) => {
          this.retourLoading = false;
          this.showRetourModal = false;

          if (updated.montantAmende > 0) {
            this.successMessage =
              `Retour enregistré. Amende appliquée : ${updated.montantAmende.toFixed(2)}€ ` +
              `déduite de la caution de ${updated.utilisateur?.nom} ${updated.utilisateur?.prenom}.`;
          } else {
            this.successMessage =
              `Retour enregistré pour "${this.getTitre(emprunt)}".`;
          }

          this.cdr.detectChanges();
          this.loadEmprunts();
        },
        error: (err: HttpErrorResponse) => {
          this.retourLoading = false;

          const body: unknown = err.error;

          this.errorMessage =
            typeof body === 'object' &&
            body !== null &&
            'message' in body &&
            typeof body.message === 'string'
              ? body.message
              : "Erreur lors de l'enregistrement du retour.";

          this.showRetourModal = false;
          this.cdr.detectChanges();
        },
      });
  }

  isLate(e: Emprunt): boolean {
    if (e.dateRetourEffective || !e.dateFinPrevue) return false;
    return new Date() > new Date(e.dateFinPrevue);
  }

  get retardsCount(): number {
    return this.emprunts.filter((e) => e.enRetard).length;
  }

  get enCoursCount(): number {
    return this.emprunts.filter((e) => !e.dateRetourEffective).length;
  }

  logout(): void {
    this.authService.logout();
  }
}
