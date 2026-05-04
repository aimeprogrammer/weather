import { Component, OnInit } from '@angular/core';
import { ForecastService } from '../../services/forecast/forecast.service';

@Component({
  selector: 'app-weather-forecast',
  templateUrl: './weather-forecast.component.html',
  styleUrls: ['./weather-forecast.component.scss'],
})
export class WeatherForecastComponent implements OnInit {
  forecasts: any[] = [];
  city: string = '';
  loading = false;
  error: string = '';

  constructor(private forecastService: ForecastService) {}

  ngOnInit(): void {}

  searchForecast(): void {
    if (!this.city.trim()) {
      this.error = 'Please enter a city name';
      return;
    }

    this.loading = true;
    this.error = '';

    this.forecastService.getWeatherForecast(this.city).subscribe({
      next: (data) => {
        this.forecasts = data.list || [];
        this.loading = false;
      },
      error: (err) => {
        this.error = 'City not found or API error';
        this.forecasts = [];
        this.loading = false;
        console.error('Forecast error:', err);
      },
    });
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.searchForecast();
    }
  }

  getWeatherIcon(iconCode: string): string {
    return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}

