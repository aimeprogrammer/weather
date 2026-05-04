import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AlertsService {
  private apiUrl = 'http://localhost:5260/api/Alerts';

  constructor(private http: HttpClient) {}

  // Get all alerts for a user
  getAlerts(userId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${userId}`);
  }

  // Create a new alert
  createAlert(userId: number, city: string, alertType: string, condition: string, thresholdValue?: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/create`, {
      user_id: userId,
      city,
      alert_type: alertType,
      condition,
      threshold_value: thresholdValue,
    });
  }

  // Update alert
  updateAlert(alertId: number, isActive: boolean, thresholdValue?: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/update/${alertId}`, {
      is_active: isActive,
      threshold_value: thresholdValue,
    });
  }

  // Delete alert
  removeAlert(alertId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/remove/${alertId}`);
  }
}

