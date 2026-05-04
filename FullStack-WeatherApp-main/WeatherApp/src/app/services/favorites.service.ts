import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private apiUrl = 'http://localhost:5260/api/Favorites';
  private favoritesSubject = new BehaviorSubject<any[]>([]);
  public favorites$ = this.favoritesSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Get all favorites for a user
  getFavorites(userId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${userId}`);
  }

  // Add city to favorites
  addFavorite(userId: number, city: string, country: string, latitude?: number, longitude?: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/add`, {
      user_id: userId,
      city,
      country,
      latitude,
      longitude,
    });
  }

  // Remove city from favorites
  removeFavorite(favoriteId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/remove/${favoriteId}`);
  }

  // Update favorites in memory
  setFavorites(favorites: any[]): void {
    this.favoritesSubject.next(favorites);
  }

  // Get current favorites from subject
  getCurrentFavorites(): any[] {
    return this.favoritesSubject.value;
  }
}

