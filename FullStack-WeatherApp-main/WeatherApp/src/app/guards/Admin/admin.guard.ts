import { Injectable, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { CanActivate } from '@angular/router';
import { Observable } from 'rxjs';

import { state } from '@angular/animations';
import { Router } from '@angular/router';
import { SharedDataService } from '../../services/sharing/shared-data.service';
import { AuthService } from '../../services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AdminGuard {
  constructor(
    private auth: AuthService,
    private share: SharedDataService,
    private router: Router
  ) {}
  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    if (this.share.getRole() === 'Admin' && this.auth.isLoggedIn()) {
      return true;
    } else if (this.share.getRole() !== 'Admin') {
      this.auth.signOut();
      alert('Only Admin Can Access this page');

      return false;
    } else {
      this.router.navigate([`login`]);
      return false;
    }
  }
}

