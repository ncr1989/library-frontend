
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth';
import { Navbar } from '../../../shared/navbar/navbar';

type UserRole =
  | 'ETUDIANT'
  | 'ENSEIGNANT'
  | 'BIBLIOTHECAIRE'
  | 'USER';

interface Adresse {
  id?: number;
  numero?: number | string | null;
  rue?: string | null;
  ville?: string | null;
  codePostal?: number | string | null;
}

interface AdresseForm {
  numero: number | string;
  rue: string;
  ville: string;
  codePostal: number | string;
}

interface Utilisateur {
  id: number | string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
  caution?: number | null;
  adresse?: Adresse | null;
  numeroMatricule?: number | string | null;
  nomDepartement?: string | null;
  numeroEtudiant?: number | string | null;
}

interface UserForm {
  id: number | string | null;
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string;
  caution: number;
  role: UserRole;
  adresse: AdresseForm;
}

interface UpdateUtilisateurPayload {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  caution: number;
  password?: string;
  adresse?: AdresseForm;
}

interface CreateUtilisateurPayload {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone: string;
  caution: number;
  role: UserRole;
  adresse: AdresseForm | null;
}

function createEmptyUserForm(): UserForm {
  return {
    id: null,
    nom: '',
    prenom: '',
    email: '',
    password: '',
    telephone: '',
    caution: 0,
    role: 'ETUDIANT',
    adresse: {
      numero: '',
      rue: '',
      ville: '',
      codePostal: '',
    },
  };
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;

    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = (body as { message?: unknown }).message;

      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
  }

  return fallback;
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Navbar],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly apiUrl = '/api';

  utilisateurs: Utilisateur[] = [];
  filtered: Utilisateur[] = [];
  adresses: Adresse[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';

  showDeleteModal = false;
  userToDelete: Utilisateur | null = null;

  searchTerm = '';
  selectedRole = '';

  showModal = false;
  isEditing = false;

  form: UserForm = createEmptyUserForm();

  ngOnInit(): void {
    this.loadUsers();
    this.loadAdresses();
  }

  loadUsers(): void {
    this.loading = true;

    this.http.get<Utilisateur[]>(`${this.apiUrl}/utilisateurs`).subscribe({
      next: (data) => {
        this.utilisateurs = data;
        this.applyFilter();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erreur lors du chargement des utilisateurs.';
        this.loading = false;
      },
    });
  }

  loadAdresses(): void {
    this.http.get<Adresse[]>(`${this.apiUrl}/adresses`).subscribe({
      next: (data) => {
        this.adresses = data;
      },
      error: () => {
        this.adresses = [];
        this.errorMessage = 'Erreur lors du chargement des adresses.';
      },
    });
  }

  applyFilter(): void {
    const search = this.searchTerm.toLowerCase().trim();

    this.filtered = this.utilisateurs.filter((user) => {
      const matchSearch =
        !search ||
        user.nom?.toLowerCase().includes(search) ||
        user.prenom?.toLowerCase().includes(search) ||
        user.email?.toLowerCase().includes(search);

      const matchRole =
        !this.selectedRole || this.getRole(user) === this.selectedRole;

      return matchSearch && matchRole;
    });
  }

  openAdd(): void {
    this.isEditing = false;
    this.form = createEmptyUserForm();
    this.showModal = true;
  }

  openEdit(user: Utilisateur): void {
    this.isEditing = true;

    this.form = {
      id: user.id,
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      password: '',
      telephone: user.telephone ?? '',
      caution: user.caution ?? 0,
      role: this.getRole(user),
      adresse: user.adresse
        ? {
            numero: user.adresse.numero ?? '',
            rue: user.adresse.rue ?? '',
            ville: user.adresse.ville ?? '',
            codePostal: user.adresse.codePostal ?? '',
          }
        : {
            numero: '',
            rue: '',
            ville: '',
            codePostal: '',
          },
    };

    this.showModal = true;
  }

  save(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const hasAdresse = Boolean(
      this.form.adresse.rue.trim() &&
      this.form.adresse.ville.trim()
    );

    if (this.isEditing) {
      this.updateUser(hasAdresse);
    } else {
      this.createUser(hasAdresse);
    }
  }

  private updateUser(hasAdresse: boolean): void {
    if (this.form.id === null) {
      this.errorMessage = 'Identifiant utilisateur manquant.';
      return;
    }

    const endpoint = this.getRoleEndpoint(this.form.role);

    const payload: UpdateUtilisateurPayload = {
      nom: this.form.nom,
      prenom: this.form.prenom,
      email: this.form.email,
      telephone: this.form.telephone,
      caution: this.form.caution,
    };

    if (this.form.password) {
      payload.password = this.form.password;
    }

    if (hasAdresse) {
      payload.adresse = this.form.adresse;
    }

    this.http
      .put<void>(
        `${this.apiUrl}/${endpoint}/${this.form.id}`,
        payload
      )
      .subscribe({
        next: () => {
          this.successMessage = 'Utilisateur modifié avec succès.';
          this.showModal = false;
          this.loadUsers();
        },
        error: () => {
          this.errorMessage = 'Erreur lors de la modification.';
        },
      });
  }

  private createUser(hasAdresse: boolean): void {
    const registerPayload: CreateUtilisateurPayload = {
      nom: this.form.nom,
      prenom: this.form.prenom,
      email: this.form.email,
      password: this.form.password,
      telephone: this.form.telephone,
      caution: this.form.caution,
      role: this.form.role,
      adresse: hasAdresse ? this.form.adresse : null,
    };

    this.http
      .post<void>(`${this.apiUrl}/auth/register`, registerPayload)
      .subscribe({
        next: () => {
          this.successMessage = 'Utilisateur créé avec succès.';
          this.showModal = false;
          this.loadUsers();
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 409) {
            this.errorMessage = 'Cet email est déjà utilisé.';
          } else {
            this.errorMessage = 'Erreur lors de la création.';
          }
        },
      });
  }

  openDelete(user: Utilisateur): void {
    this.userToDelete = user;
    this.showDeleteModal = true;
  }

  confirmerDelete(): void {
    if (!this.userToDelete) {
      return;
    }

    const user = this.userToDelete;
    const endpoint = this.getRoleEndpoint(this.getRole(user));

    this.http
      .delete<void>(`${this.apiUrl}/${endpoint}/${user.id}`)
      .subscribe({
        next: () => {
          this.successMessage = 'Utilisateur supprimé.';
          this.showDeleteModal = false;
          this.userToDelete = null;
          this.loadUsers();
        },
        error: (error: unknown) => {
          this.errorMessage = getApiErrorMessage(
            error,
            'Erreur lors de la suppression.'
          );

          this.showDeleteModal = false;
          this.cdr.detectChanges();
        },
      });
  }

  getRole(user: Utilisateur): UserRole {
    if (user.numeroMatricule !== undefined && user.numeroMatricule !== null) {
      return 'BIBLIOTHECAIRE';
    }

    if (user.nomDepartement !== undefined && user.nomDepartement !== null) {
      return 'ENSEIGNANT';
    }

    if (user.numeroEtudiant !== undefined && user.numeroEtudiant !== null) {
      return 'ETUDIANT';
    }

    return 'USER';
  }

  getRoleEndpoint(role: UserRole): string {
    switch (role) {
      case 'BIBLIOTHECAIRE':
        return 'bibliothecaires';

      case 'ENSEIGNANT':
        return 'enseignants';

      default:
        return 'etudiants';
    }
  }

  getRoleBadgeClass(user: Utilisateur): string {
    switch (this.getRole(user)) {
      case 'BIBLIOTHECAIRE':
        return 'bg-danger';

      case 'ENSEIGNANT':
        return 'bg-warning text-dark';

      default:
        return 'bg-primary';
    }
  }

  getRoleLabel(user: Utilisateur): string {
    switch (this.getRole(user)) {
      case 'BIBLIOTHECAIRE':
        return 'Bibliothécaire';

      case 'ENSEIGNANT':
        return 'Enseignant';

      default:
        return 'Étudiant';
    }
  }

  getInitials(user: Utilisateur): string {
    return `${user.nom?.[0] ?? ''}${user.prenom?.[0] ?? ''}`.toUpperCase();
  }

  getAdresseLabel(user: Utilisateur): string {
    if (!user.adresse) {
      return '—';
    }

    const numero = user.adresse.numero != null
      ? `${user.adresse.numero} `
      : '';

    const rue = user.adresse.rue ?? '';
    const ville = user.adresse.ville ?? '';

    const street = `${numero}${rue}`.trim();

    const parts = [street, ville].filter((part) => part.length > 0);

    return parts.length > 0 ? parts.join(', ') : '—';
  }

  logout(): void {
    this.authService.logout();
  }
}
