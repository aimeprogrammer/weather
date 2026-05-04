import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private baseUrl: string = 'http://localhost:5260/api/User/Users';
  private reportUrl: string = 'http://localhost:5260/api/User/WeatherLog';
  private historyUrl: string = 'http://localhost:5260/api/Weather/all';
  constructor(private http: HttpClient) {}

  getUsers() {
    return this.http.get<any>(this.baseUrl);
  }

  getWeatherStats() {
    return this.http.get<any>(this.reportUrl);
  }
  getWeatherHistory() {
    return this.http.get<any>(this.historyUrl);
  }
}

