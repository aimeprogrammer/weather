// src/app/weather.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class ForecastService {
  private apiKey = 'ada6a287c7a3ea49ee2c4016583e8b5d';
  private apiUrl = `https://api.openweathermap.org/data/2.5/forecast`;

  constructor(private http: HttpClient) {}

  getWeatherForecast(city: string): Observable<any> {
    return this.http
      .get(`${this.apiUrl}?q=${city}&&appid=${this.apiKey}&units=metric`)
      .pipe(
        map((data: any) => {
          // Filter data to get only 12:00 PM (midday) forecasts for each day
          const filteredList = data.list.filter((forecast: any) =>
            forecast.dt_txt.includes('12:00:00')
          );
          return { ...data, list: filteredList };
        })
      );
  }
}
// https://api.openweathermap.org/data/2.5/forecast?q=london&cnt=5&appid=ada6a287c7a3ea49ee2c4016583e8b5d

