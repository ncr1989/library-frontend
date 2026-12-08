
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  
  const allowedRoles = route.data['roles'] as string[];

  
  if (allowedRoles.includes(auth.getRole())) {
    return true;
  }

  
  return router.createUrlTree(['/dashboard']);
};
