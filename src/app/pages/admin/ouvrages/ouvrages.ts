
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

// Data models

interface Auteur {
  id: number;
  nom: string;
  prenom: string;
}

interface Categorie {
  id: number;
  nom: string;
}

interface Emplacement {
  id: number;
  niveau: number;
  numeroTravee: number;
  categorie?: Categorie | null;
}

interface Exemplaire {
  id: number;
  codeBarre: number;
  disponible: boolean;
  emplacement?: Emplacement | null;
  ouvrage?: { id: number } | null;
}

interface Ouvrage {
  id: number;
  titre: string;
  caution: number;
  anneePublication: string;
  isbn?: string | number | null;
  numeroVolume?: string | number | null;
  dateDeParution?: string | null;
  auteurs?: Auteur[];
  exemplaires?: Exemplaire[];
}

type OuvrageType = 'LIVRE' | 'REVUE';

interface OuvrageForm {
  id: number | null;
  titre: string;
  caution: number;
  anneePublication: string;
  type: OuvrageType;
  isbn: string;
  numeroVolume: string;
  dateDeParution: string;
}

interface ExemplaireForm {
  codeBarre: string;
  niveau: string;
  numeroTravee: string;
  categorieId: number | string | null;
}

interface CreateExemplaireRequest {
  codeBarre: number;
  disponible: boolean;
  ouvrage: { id: number };
  emplacement: { id: number };
}

@Component({
  selector: 'app-ouvrages',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Navbar],
  templateUrl: './ouvrages.html',
  styleUrl: './ouvrages.css',
})
export class Ouvrages implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = '/api';

  ouvrages: Ouvrage[] = [];
  filtered: Ouvrage[] = [];
  categories: Categorie[] = [];

  loading = false;
  successMessage = '';
  errorMessage = '';

  searchTerm = '';
  selectedType = '';

  auteurs: Auteur[] = [];
  selectedAuteurIds: number[] = [];
  newAuteurNom = '';
  newAuteurPrenom = '';
  showNewAuteur = false;

  showModal = false;
  isEditing = false;

  form: OuvrageForm = this.createEmptyOuvrageForm();

  showDeleteModal = false;
  ouvrageToDelete: Ouvrage | null = null;

  showExemplairesPanel = false;
  selectedOuvrage: Ouvrage | null = null;

  showAddExemplaireForm = false;
  exemplaireForm: ExemplaireForm = this.createEmptyExemplaireForm();

  newCategorieNom = '';
  showNewCategorie = false;
  exemplaireLoading = false;

  showDeleteExemplaireModal = false;
  exemplaireToDelete: Exemplaire | null = null;

  ngOnInit(): void {
    this.loadOuvrages();
    this.loadCategories();
    this.loadAuteurs();
  }

  private createEmptyOuvrageForm(): OuvrageForm {
    return {
      id: null,
      titre: '',
      caution: 0,
      anneePublication: '',
      type: 'LIVRE',
      isbn: '',
      numeroVolume: '',
      dateDeParution: '',
    };
  }

  private createEmptyExemplaireForm(): ExemplaireForm {
    return {
      codeBarre: '',
      niveau: '',
      numeroTravee: '',
      categorieId: null,
    };
  }

  private getErrorMessage(
    error: unknown,
    fallback: string
  ): string {
    if (error instanceof HttpErrorResponse) {
      const body: unknown = error.error;

      if (
        typeof body === 'object' &&
        body !== null &&
        'message' in body &&
        typeof body.message === 'string'
      ) {
        return body.message;
      }
    }

    return fallback;
  }

  loadAuteurs(): void {
    this.http.get<Auteur[]>(`${this.apiUrl}/auteurs`).subscribe({
      next: (data) => {
        this.auteurs = data;
      },
      error: () => {
        this.errorMessage = 'Erreur lors du chargement des auteurs.';
        this.cdr.detectChanges();
      },
    });
  }

  isAuteurSelected(id: number): boolean {
    return this.selectedAuteurIds.includes(id);
  }

  toggleAuteur(id: number): void {
    if (this.isAuteurSelected(id)) {
      this.selectedAuteurIds = this.selectedAuteurIds.filter(
        (a) => a !== id
      );
    } else {
      this.selectedAuteurIds.push(id);
    }
  }

  createAndSelectAuteur(): void {
    if (!this.newAuteurNom.trim()) return;

    this.http
      .post<Auteur>(`${this.apiUrl}/auteurs`, {
        nom: this.newAuteurNom,
        prenom: this.newAuteurPrenom,
      })
      .subscribe({
        next: (auteur) => {
          this.auteurs.push(auteur);
          this.selectedAuteurIds.push(auteur.id);
          this.newAuteurNom = '';
          this.newAuteurPrenom = '';
          this.showNewAuteur = false;
        },
        error: (error: unknown) => {
          this.errorMessage = this.getErrorMessage(
            error,
            "Erreur lors de la création de l'auteur."
          );
          this.cdr.detectChanges();
        },
      });
  }

  loadOuvrages(): void {
    this.loading = true;

    const selectedOuvrageId = this.selectedOuvrage?.id;

    this.http.get<Ouvrage[]>(`${this.apiUrl}/ouvrages`).subscribe({
      next: (data) => {
        this.ouvrages = data;
        this.applyFilter();

        // Refresh the selected ouvrage after reloading the list.
        if (selectedOuvrageId !== undefined) {
          this.selectedOuvrage =
            data.find((o) => o.id === selectedOuvrageId) ?? null;
        }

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

  loadCategories(): void {
    this.http.get<Categorie[]>(`${this.apiUrl}/categories`).subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: () => {
        this.errorMessage = 'Erreur lors du chargement des catégories.';
        this.cdr.detectChanges();
      },
    });
  }

  applyFilter(): void {
    this.filtered = this.ouvrages.filter((o) => {
      const matchSearch =
        !this.searchTerm ||
        o.titre?.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchType =
        !this.selectedType || this.getType(o) === this.selectedType;

      return matchSearch && matchType;
    });
  }

  getType(o: Ouvrage): string {
    if (o.isbn !== undefined) return 'LIVRE';
    if (o.numeroVolume !== undefined) return 'REVUE';
    return 'OUVRAGE';
  }

  getTypeLabel(o: Ouvrage): string {
    switch (this.getType(o)) {
      case 'LIVRE':
        return 'Livre';
      case 'REVUE':
        return 'Revue';
      default:
        return 'Ouvrage';
    }
  }

  getTypeBadge(o: Ouvrage): string {
    switch (this.getType(o)) {
      case 'LIVRE':
        return 'bg-primary';
      case 'REVUE':
        return 'bg-warning text-dark';
      default:
        return 'bg-secondary';
    }
  }

  getDisponibles(o: Ouvrage): number {
    return o.exemplaires?.filter((e) => e.disponible).length ?? 0;
  }

  getTotalExemplaires(o: Ouvrage): number {
    return o.exemplaires?.length ?? 0;
  }

  openAdd(): void {
    this.isEditing = false;
    this.selectedAuteurIds = [];
    this.showNewAuteur = false;
    this.form = this.createEmptyOuvrageForm();
    this.showModal = true;
  }

  openEdit(o: Ouvrage): void {
    this.isEditing = true;

    this.selectedAuteurIds = o.auteurs?.map((a) => a.id) ?? [];
    this.showNewAuteur = false;

    this.form = {
      id: o.id,
      titre: o.titre,
      caution: o.caution,
      anneePublication: o.anneePublication ?? '',
      type: this.getType(o) as OuvrageType,
      isbn: o.isbn == null ? '' : String(o.isbn),
      numeroVolume:
        o.numeroVolume == null ? '' : String(o.numeroVolume),
      dateDeParution: o.dateDeParution ?? '',
    };

    this.showModal = true;
  }

  save(): void {
    this.successMessage = '';
    this.errorMessage = '';

    const endpoint = this.form.type === 'LIVRE' ? 'livres' : 'revues';

    const payload = {
      ...this.form,
      auteurs: this.selectedAuteurIds.map((id) => ({ id })),
    };

    if (this.isEditing) {
      if (this.form.id === null) {
        this.errorMessage = "Identifiant de l'ouvrage manquant.";
        return;
      }

      this.http
        .put<Ouvrage>(
          `${this.apiUrl}/${endpoint}/${this.form.id}`,
          payload
        )
        .subscribe({
          next: () => {
            this.showModal = false;
            this.successMessage = 'Ouvrage modifié.';
            this.loadOuvrages();
          },
          error: (error: unknown) => {
            this.errorMessage = this.getErrorMessage(
              error,
              'Erreur lors de la modification.'
            );
            this.cdr.detectChanges();
          },
        });
    } else {
      this.http
        .post<Ouvrage>(`${this.apiUrl}/${endpoint}`, payload)
        .subscribe({
          next: () => {
            this.showModal = false;
            this.successMessage = 'Ouvrage créé.';
            this.loadOuvrages();
          },
          error: (error: unknown) => {
            this.errorMessage = this.getErrorMessage(
              error,
              'Erreur lors de la création.'
            );
            this.cdr.detectChanges();
          },
        });
    }
  }

  openDelete(o: Ouvrage): void {
    this.ouvrageToDelete = o;
    this.showDeleteModal = true;
  }

  confirmerDelete(): void {
    const ouvrage = this.ouvrageToDelete;

    if (!ouvrage) return;

    this.successMessage = '';
    this.errorMessage = '';

    const endpoint =
      this.getType(ouvrage) === 'LIVRE' ? 'livres' : 'revues';

    this.http
      .delete<void>(`${this.apiUrl}/${endpoint}/${ouvrage.id}`)
      .subscribe({
        next: () => {
          this.successMessage = 'Ouvrage supprimé.';
          this.showDeleteModal = false;

          // Close the copies panel if it belongs to the deleted ouvrage.
          if (this.selectedOuvrage?.id === ouvrage.id) {
            this.closeExemplaires();
          }

          this.ouvrageToDelete = null;
          this.loadOuvrages();
        },
        error: (error: unknown) => {
          this.errorMessage = this.getErrorMessage(
            error,
            'Erreur lors de la suppression.'
          );
          this.showDeleteModal = false;
          this.cdr.detectChanges();
        },
      });
  }

  openExemplaires(o: Ouvrage): void {
    this.selectedOuvrage = o;
    this.showExemplairesPanel = true;
    this.showAddExemplaireForm = false;
    this.exemplaireForm = this.createEmptyExemplaireForm();
  }

  closeExemplaires(): void {
    this.showExemplairesPanel = false;
    this.selectedOuvrage = null;
    this.showAddExemplaireForm = false;
  }

  addExemplaire(): void {
    if (
      !this.exemplaireForm.codeBarre ||
      !this.exemplaireForm.niveau ||
      !this.exemplaireForm.numeroTravee ||
      !this.exemplaireForm.categorieId
    ) {
      this.errorMessage = "Veuillez remplir tous les champs de l'exemplaire.";
      return;
    }

    const ouvrage = this.selectedOuvrage;

    if (!ouvrage) {
      this.errorMessage = 'Veuillez sélectionner un ouvrage.';
      return;
    }

    this.exemplaireLoading = true;
    this.errorMessage = '';

    const emplacement = {
      niveau: Number.parseInt(this.exemplaireForm.niveau, 10),
      numeroTravee: Number.parseInt(
        this.exemplaireForm.numeroTravee,
        10
      ),
      categorie: {
        id: Number(this.exemplaireForm.categorieId),
      },
    };

    this.http
      .post<Emplacement>(`${this.apiUrl}/emplacements`, emplacement)
      .subscribe({
        next: (emp) => {
          const exemplaire: CreateExemplaireRequest = {
            codeBarre: Number.parseInt(
              this.exemplaireForm.codeBarre,
              10
            ),
            disponible: true,
            ouvrage: { id: ouvrage.id },
            emplacement: { id: emp.id },
          };

          this.http
            .post<Exemplaire>(
              `${this.apiUrl}/exemplaires`,
              exemplaire
            )
            .subscribe({
              next: () => {
                this.exemplaireLoading = false;
                this.showAddExemplaireForm = false;
                this.successMessage = 'Exemplaire ajouté.';
                this.loadOuvrages();
              },
              error: (error: unknown) => {
                this.exemplaireLoading = false;
                this.errorMessage = this.getErrorMessage(
                  error,
                  "Erreur lors de l'ajout de l'exemplaire."
                );
                this.cdr.detectChanges();
              },
            });
        },
        error: (error: unknown) => {
          this.exemplaireLoading = false;
          this.errorMessage = this.getErrorMessage(
            error,
            "Erreur lors de la création de l'emplacement."
          );
          this.cdr.detectChanges();
        },
      });
  }

  openDeleteExemplaire(ex: Exemplaire): void {
    this.exemplaireToDelete = ex;
    this.showDeleteExemplaireModal = true;
  }

  confirmerDeleteExemplaire(): void {
    const exemplaire = this.exemplaireToDelete;

    if (!exemplaire) return;

    this.http
      .delete<void>(`${this.apiUrl}/exemplaires/${exemplaire.id}`)
      .subscribe({
        next: () => {
          this.successMessage = 'Exemplaire supprimé.';
          this.showDeleteExemplaireModal = false;
          this.exemplaireToDelete = null;
          this.loadOuvrages();
        },
        error: (error: unknown) => {
          this.errorMessage = this.getErrorMessage(
            error,
            'Erreur lors de la suppression.'
          );
          this.showDeleteExemplaireModal = false;
          this.cdr.detectChanges();
        },
      });
  }

  createAndSelectCategorie(): void {
    if (!this.newCategorieNom.trim()) return;

    this.http
      .post<Categorie>(`${this.apiUrl}/categories`, {
        nom: this.newCategorieNom,
      })
      .subscribe({
        next: (cat) => {
          this.categories.push(cat);
          this.exemplaireForm.categorieId = cat.id;
          this.newCategorieNom = '';
          this.showNewCategorie = false;
        },
        error: (error: unknown) => {
          this.errorMessage = this.getErrorMessage(
            error,
            'Erreur lors de la création de la catégorie.'
          );
          this.cdr.detectChanges();
        },
      });
  }

  getCategorieNom(ex: Exemplaire): string {
    return ex.emplacement?.categorie?.nom || '—';
  }

  getEmplacementLabel(ex: Exemplaire): string {
    if (!ex.emplacement) return '—';

    return `Niveau ${ex.emplacement.niveau}, Travée ${ex.emplacement.numeroTravee}`;
  }

  logout(): void {
    this.authService.logout();
  }
}
