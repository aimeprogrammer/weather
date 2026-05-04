import { Injectable, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { CanActivate } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { state } from '@angular/animations';
import { Router } from '@angular/router';
import { SharedDataService } from '../services/sharing/shared-data.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard {
  constructor(
    private auth: AuthService,
    private share: SharedDataService,
    private router: Router
  ) {}
  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    if (this.auth.isLoggedIn()) {
      console.log(this.auth.isLoggedIn());
      return true;
    } else {
      this.router.navigate(['/login']);
      alert('please login first');
      return false;
    }
  }
}

