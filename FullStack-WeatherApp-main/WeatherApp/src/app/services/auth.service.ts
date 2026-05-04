import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';
import { Observable } from 'rxjs';
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private userPayload: any;
  private baseUrl: string = 'http://localhost:5260/api/User/';
  constructor(private http: HttpClient, private router: Router) {
    this.userPayload = this.decodedToken();
  }
  signUp(userObj: any) {
    return this.http.post<any>(`${this.baseUrl}register`, userObj);
  }

  toggleRole(userName: string): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}ToggleRole`, {
      username: userName,
    });
  }

  signOut() {
    localStorage.clear();
    this.router.navigate([`login`]);
  }

  gotoweather() {
    this.router.navigate([`weather`]);
  }
  login(loginObj: any) {
    return this.http.post<any>(`${this.baseUrl}authenticate`, loginObj);
  }
  storeToken(token: string) {
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isLoggedIn() {
    return !!this.getToken();
  }
  decodedToken() {
    const helper = new JwtHelperService();
    const token = this.getToken()!;
    return helper.decodeToken(token);
  }

  getFullNameFromToken() {
    if (this.userPayload) return this.userPayload.name;
  }

  getRoleFromToken() {
    if (this.userPayload) return this.userPayload.role;
  }

  logout() {
    this.signOut();
  }
}

