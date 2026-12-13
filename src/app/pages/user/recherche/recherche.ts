import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';
import { Navbar } from '../../../shared/navbar/navbar';

interface Auteur {
  nom: string;
  prenom: string;
}

interface Theme {
  nomTheme: string;
}

interface Exemplaire {
  id: number;
  disponible: boolean;
}

interface Ouvrage {
  id: number;
  titre: string;
  anneePublication?: string | null;
  isbn?: string | null;
  numeroVolume?: number | string | null;
  caution: number;
  auteurs?: Auteur[] | null;
  themes?: Theme[] | null;
  exemplaires?: Exemplaire[] | null;
}

interface UtilisateurCaution {
  caution?: number | null;
}

interface CreationEmprunt {
  dateDebut: string;
  dateFinPrevue: string;
  utilisateur: { id: number };
  exemplaire: { id: number };
}

function getApiErrorMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }

  const body: unknown = error.error;

  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const errorBody = body as Record<string, unknown>;

  if (typeof errorBody['detail'] === 'string') {
    return errorBody['detail'];
  }

  if (typeof errorBody['message'] === 'string') {
    return errorBody['message'];
  }

  return null;
}

@Component({
  selector: 'app-recherche',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Navbar],
  templateUrl: './recherche.html',
  styleUrl: './recherche.css',
})
export class Recherche implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = '/api';

  searchMode: 'simple' | 'avancee' = 'simple';
  searchTitre = '';
  searchAuteur = '';
  searchAnnee = '';
  searchTheme = '';
  availableThemes: string[] = [];

  ouvrages: Ouvrage[] = [];
  filteredOuvrages: Ouvrage[] = [];
  loading = false;

  userCaution = 0;

  showEmpruntModal = false;
  selectedOuvrage: Ouvrage | null = null;
  selectedExemplaire: Exemplaire | null = null;

  empruntForm = {
    dateDebut: new Date().toISOString().slice(0, 10),
    dateFinPrevue: '',
  };

  empruntLoading = false;
  empruntSuccess = false;
  successMessage = '';
  errorMessage = '';
  cautionError = '';

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadAllOuvrages();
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

  loadAllOuvrages(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<Ouvrage[]>(`${this.apiUrl}/ouvrages`).subscribe({
      next: (data) => {
        this.ouvrages = data;
        this.filteredOuvrages = data;

        const themes = new Set<string>();

        data.forEach((ouvrage) => {
          (ouvrage.themes ?? []).forEach((theme) => {
            if (theme.nomTheme) {
              themes.add(theme.nomTheme);
            }
          });
        });

        this.availableThemes = Array.from(themes).sort();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Erreur lors du chargement des ouvrages.';
        this.cdr.detectChanges();
      },
    });
  }

  search(): void {
    this.filteredOuvrages = this.ouvrages.filter((ouvrage) => {
      if (this.searchMode === 'simple') {
        return (
          !this.searchTitre ||
          ouvrage.titre.toLowerCase().includes(this.searchTitre.toLowerCase())
        );
      }

      const matchAuteur =
        !this.searchAuteur ||
        (ouvrage.auteurs ?? []).some((auteur) =>
          `${auteur.nom} ${auteur.prenom}`
            .toLowerCase()
            .includes(this.searchAuteur.toLowerCase()),
        );

      const matchAnnee =
        !this.searchAnnee ||
        (ouvrage.anneePublication?.startsWith(this.searchAnnee) ?? false);

      const matchTheme =
        !this.searchTheme ||
        (ouvrage.themes ?? []).some((theme) => theme.nomTheme === this.searchTheme);

      return matchAuteur && matchAnnee && matchTheme;
    });
  }

  resetSearch(): void {
    this.searchTitre = '';
    this.searchAuteur = '';
    this.searchAnnee = '';
    this.searchTheme = '';
    this.filteredOuvrages = this.ouvrages;
  }

  getType(ouvrage: Ouvrage): string {
    if (ouvrage.isbn !== undefined && ouvrage.isbn !== null) {
      return 'Livre';
    }

    if (ouvrage.numeroVolume !== undefined && ouvrage.numeroVolume !== null) {
      return 'Revue';
    }

    return 'Ouvrage';
  }

  getTypeBadge(ouvrage: Ouvrage): string {
    if (ouvrage.isbn !== undefined && ouvrage.isbn !== null) {
      return 'bg-primary';
    }

    if (ouvrage.numeroVolume !== undefined && ouvrage.numeroVolume !== null) {
      return 'bg-warning text-dark';
    }

    return 'bg-secondary';
  }

  getAuteurs(ouvrage: Ouvrage): string {
    const auteurs = (ouvrage.auteurs ?? [])
      .map((auteur) => `${auteur.prenom} ${auteur.nom}`)
      .join(', ');

    return auteurs || '—';
  }

  getThemes(ouvrage: Ouvrage): string {
    const themes = (ouvrage.themes ?? [])
      .map((theme) => theme.nomTheme)
      .join(', ');

    return themes || '—';
  }

  hasDisponibleExemplaire(ouvrage: Pick<Ouvrage, 'exemplaires'>): boolean {
    return (ouvrage.exemplaires ?? []).some((exemplaire) => exemplaire.disponible);
  }

  canAfford(ouvrage: Pick<Ouvrage, 'caution'>): boolean {
    return this.userCaution >= ouvrage.caution;
  }

  openEmprunt(ouvrage: Ouvrage): void {
    this.selectedOuvrage = ouvrage;
    this.selectedExemplaire =
      (ouvrage.exemplaires ?? []).find((exemplaire) => exemplaire.disponible) ?? null;

    this.empruntForm.dateDebut = new Date().toISOString().slice(0, 10);

    const returnDate = new Date();
    returnDate.setDate(returnDate.getDate() + 14);
    this.empruntForm.dateFinPrevue = returnDate.toISOString().slice(0, 10);

    this.successMessage = '';
    this.errorMessage = '';
    this.cautionError = '';
    this.empruntSuccess = false;
    this.empruntLoading = false;

    if (!this.canAfford(ouvrage)) {
      this.cautionError =
        `Solde insuffisant. Votre caution : ${this.userCaution.toFixed(2)}€ — ` +
        `Caution requise : ${ouvrage.caution.toFixed(2)}€`;
    }

    this.showEmpruntModal = true;
  }

  closeModal(): void {
    this.showEmpruntModal = false;
    this.empruntSuccess = false;
    this.successMessage = '';
    this.errorMessage = '';
    this.cautionError = '';
    this.cdr.detectChanges();
  }

  confirmerEmprunt(): void {
    const ouvrage = this.selectedOuvrage;
    const exemplaire = this.selectedExemplaire;

    if (!ouvrage || !exemplaire) {
      this.errorMessage = 'Aucun exemplaire disponible.';
      return;
    }

    if (!this.canAfford(ouvrage)) {
      this.errorMessage =
        `Caution insuffisante. Solde : ${this.userCaution.toFixed(2)}€ — ` +
        `Requis : ${ouvrage.caution.toFixed(2)}€`;
      return;
    }

    const userId = Number.parseInt(this.authService.getUserId(), 10);

    if (!Number.isInteger(userId) || userId <= 0) {
      this.errorMessage = 'Votre session utilisateur est invalide. Veuillez vous reconnecter.';
      return;
    }

    this.empruntLoading = true;
    this.errorMessage = '';

    const emprunt: CreationEmprunt = {
      dateDebut: this.empruntForm.dateDebut,
      dateFinPrevue: this.empruntForm.dateFinPrevue,
      utilisateur: { id: userId },
      exemplaire: { id: exemplaire.id },
    };

    this.http.post<unknown>(`${this.apiUrl}/emprunts`, emprunt).subscribe({
      next: () => {
        this.empruntLoading = false;
        this.empruntSuccess = true;
        this.successMessage = `"${ouvrage.titre}" emprunté avec succès !`;

        exemplaire.disponible = false;

        this.cdr.detectChanges();
        window.setTimeout(() => this.closeModal(), 1500);
      },
      error: (error: unknown) => {
        this.empruntLoading = false;

        if (error instanceof HttpErrorResponse && error.status === 400) {
          this.errorMessage = getApiErrorMessage(error) ?? 'Caution insuffisante.';
        } else {
          this.errorMessage = "Erreur lors de l'emprunt. Réessayez.";
        }

        this.cdr.detectChanges();
      },
    });
  }
}