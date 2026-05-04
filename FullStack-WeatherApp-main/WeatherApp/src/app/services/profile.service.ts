import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';

export interface UserProfile {
  id?: number;
  user_id: number;
  bio?: string;
  avatar_url?: string;
  phone?: string;
  location?: string;
  theme: string;
  notifications_enabled: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private apiUrl = 'http://localhost:5260/api/Profile';
  private profileSubject = new BehaviorSubject<UserProfile | null>(null);
  public profile$ = this.profileSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Get user profile
  getProfile(userId: number): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/user/${userId}`);
  }

  // Update user profile
  updateProfile(userId: number, profile: Partial<UserProfile>): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/update/${userId}`, profile);
  }

  // Set profile in memory
  setProfile(profile: UserProfile): void {
    this.profileSubject.next(profile);
  }

  // Get current profile
  getCurrentProfile(): UserProfile | null {
    return this.profileSubject.value;
  }

  // Toggle theme
  toggleTheme(userId: number, currentTheme: string): Observable<any> {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    return this.http.put<any>(`${this.apiUrl}/update/${userId}`, { theme: newTheme });
  }
}

