// src/app/forecast/forecast.component.ts
import { Component, OnInit } from '@angular/core';
import { ForecastService } from '../../services/forecast/forecast.service';
import { SharedDataService } from '../../services/sharing/shared-data.service';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';
@Component({
  selector: 'app-forecast', // Updated selector
  templateUrl: './forecast.component.html',
  styleUrls: ['./forecast.component.scss'],
})
export class ForecastComponent implements OnInit {
  city: string = 'London';
  private baseUrl: string = 'http://localhost:5260/api/User/weather';

  weatherData: any;
  Name: string = '';
  Role: string = '';

  constructor(
    private weatherService: ForecastService,
    private route: Router,
    private share: SharedDataService,
    private auth: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.Name = this.share.getName();
    this.Role = this.share.getRole();
  }
  gotoWeather() {
    this.route.navigate(['weather']);
  }
  gotoDashboard() {
    this.route.navigate(['dashboard']);
  }
  logOut() {
    this.auth.signOut();
  }
  EnterWeather() {
    this.route.navigate(['weatherinput']);
  }

  sendCityToApi(city: string): void {
    // Replace with your API URL
    this.http.post(this.baseUrl, { city: city }).subscribe((response) => {
      console.log(response);
    });
  }
  getWeather(location: string) {
    this.city = location;
    this.weatherService.getWeatherForecast(location).subscribe(
      (data) => {
        this.weatherData = data;
        console.log(this.weatherData);
        this.sendCityToApi(location);
      },
      (error) => {
        console.error('Error fetching weather data:', error);
      }
    );
  }
}

