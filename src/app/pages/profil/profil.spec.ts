
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController,
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { Profil } from './profil';
import { AuthService } from '../../core/services/auth';

const mockUser = {
  id: 3,
  nom: 'Dupont',
  prenom: 'Jean',
  email: 'jean@mail.com',
  telephone: '0633333333',
  caution: 12.5,
};

const authServiceMock = {
  getUserId: () => '3',
  getRole: () => 'ETUDIANT',
  getNom: () => 'Jean',
  isAdmin: () => false,
  isLoggedIn: () => true,
  getCaution: () => 12.5,
};

describe('Profil', () => {
  let composant: Profil;
  let fixture: ComponentFixture<Profil>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    TestBed.resetTestingModule();

    await TestBed.configureTestingModule({
      imports: [Profil],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Profil);
    composant = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);

    fixture.detectChanges();

    // Complete the initial profile request triggered by ngOnInit.
    const request = httpMock.expectOne('/api/etudiants/3');
    expect(request.request.method).toBe('GET');
    request.flush(mockUser);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait charger le profil et pré-remplir le formulaire', () => {
    expect(composant.user).toEqual(mockUser);
    expect(composant.form.nom).toBe('Dupont');
    expect(composant.form.prenom).toBe('Jean');
    expect(composant.form.telephone).toBe('0633333333');
  });

  it('devrait retourner "Étudiant" pour le label du rôle ETUDIANT', () => {
    expect(composant.roleLabel).toBe('Étudiant');
  });

  it('devrait retourner true pour cautionSuffisante quand la caution est positive', () => {
    expect(composant.cautionSuffisante).toBe(true);
  });

  it('devrait retourner false pour cautionSuffisante quand la caution est à zéro', () => {
    composant.user = {
      ...mockUser,
      caution: 0,
    };

    expect(composant.cautionSuffisante).toBe(false);
  });

  it('devrait calculer le pourcentage de caution correctement (10€ sur 20€ max = 50%)', () => {
    composant.user = {
      ...mockUser,
      caution: 10,
    };

    expect(composant.cautionPercent).toBe(50);
  });

  it('devrait afficher un message de succès après la sauvegarde', () => {
    composant.saveProfile();

    // First request: update the profile.
    const putRequest = httpMock.expectOne('/api/etudiants/3');

    expect(putRequest.request.method).toBe('PUT');
    expect(putRequest.request.body.nom).toBe(composant.form.nom);

    putRequest.flush({});

    // Second request: reload the profile after a successful update.
    const getRequest = httpMock.expectOne('/api/etudiants/3');

    expect(getRequest.request.method).toBe('GET');
    getRequest.flush(mockUser);

    expect(composant.successMessage).toBe(
      'Profil mis à jour avec succès.'
    );

    expect(composant.editing).toBe(false);
  });
});
