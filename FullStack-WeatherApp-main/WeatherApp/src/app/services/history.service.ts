import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class HistoryService {
  private apiUrl = 'http://localhost:5260/api/History';

  constructor(private http: HttpClient) {}

  // Get search history for a user
  getHistory(userId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${userId}`);
  }

  // Add city to history
  addToHistory(userId: number, city: string, country: string, latitude?: number, longitude?: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/add`, {
      user_id: userId,
      city,
      country,
      latitude,
      longitude,
    });
  }

  // Remove item from history
  removeFromHistory(historyId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/remove/${historyId}`);
  }
}

