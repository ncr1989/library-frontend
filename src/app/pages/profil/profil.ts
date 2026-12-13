
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth';
import { Navbar } from '../../shared/navbar/navbar';

interface ProfilAdresse {
  id?: number;
  numero?: number | string | null;
  rue?: string | null;
  ville?: string | null;
  codePostal?: number | string | null;
}

interface ProfilUtilisateur {
  id: number | string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
  caution?: number | null;
  adresse?: ProfilAdresse | null;
}

interface ProfilForm {
  nom: string;
  prenom: string;
  telephone: string;
}

interface ProfilUpdatePayload {
  nom: string;
  prenom: string;
  telephone: string;
}

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Navbar],
  templateUrl: './profil.html',
  styleUrl: './profil.css',
})
export class Profil implements OnInit {
  private readonly http = inject(HttpClient);
  readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  user: ProfilUtilisateur | null = null;

  loading = true;
  editing = false;
  successMessage = '';
  errorMessage = '';

  form: ProfilForm = {
    nom: '',
    prenom: '',
    telephone: '',
  };

  private readonly apiUrl = '/api';

  ngOnInit(): void {
    this.loadUser();
  }

  loadUser(): void {
    this.loading = true;
    const userId = this.authService.getUserId();

    if (!userId) {
      this.loading = false;
      this.errorMessage = 'Utilisateur introuvable.';
      return;
    }

    const endpoint = this.getEndpoint();

    this.http
      .get<ProfilUtilisateur>(`${this.apiUrl}/${endpoint}/${userId}`)
      .subscribe({
        next: (data) => {
          this.user = data;

          this.form.nom = data.nom ?? '';
          this.form.prenom = data.prenom ?? '';
          this.form.telephone = data.telephone ?? '';

          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Erreur lors du chargement du profil.';
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  get roleLabel(): string {
    switch (this.authService.getRole()) {
      case 'ADMIN':
        return 'Bibliothécaire';

      case 'ENSEIGNANT':
        return 'Enseignant';

      case 'ETUDIANT':
        return 'Étudiant';

      default:
        return '';
    }
  }

  get roleBadgeClass(): string {
    switch (this.authService.getRole()) {
      case 'ADMIN':
        return 'bg-danger';

      case 'ENSEIGNANT':
        return 'bg-warning text-dark';

      default:
        return 'bg-primary';
    }
  }

  get cautionSuffisante(): boolean {
    return (this.user?.caution ?? 0) > 0;
  }

  get cautionPercent(): number {
    const max = 20;
    const caution = this.user?.caution ?? 0;

    return Math.min(100, (caution / max) * 100);
  }

  saveProfile(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const userId = this.authService.getUserId();

    if (!userId || !this.user) {
      this.errorMessage = 'Utilisateur introuvable.';
      return;
    }

    const endpoint = this.getEndpoint();

    const payload: ProfilUpdatePayload = {
      nom: this.form.nom,
      prenom: this.form.prenom,
      telephone: this.form.telephone,
    };

    this.http
      .put<void>(
        `${this.apiUrl}/${endpoint}/${userId}`,
        {
          ...this.user,
          ...payload,
        }
      )
      .subscribe({
        next: () => {
          this.successMessage = 'Profil mis à jour avec succès.';
          this.editing = false;
          this.loadUser();
        },
        error: () => {
          this.errorMessage = 'Erreur lors de la mise à jour.';
        },
      });
  }

  getEndpoint(): string {
    switch (this.authService.getRole()) {
      case 'ADMIN':
        return 'bibliothecaires';

      case 'ENSEIGNANT':
        return 'enseignants';

      default:
        return 'etudiants';
    }
  }
}
