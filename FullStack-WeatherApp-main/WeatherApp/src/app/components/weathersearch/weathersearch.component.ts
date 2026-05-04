import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { SharedDataService } from '../../services/sharing/shared-data.service';

@Component({
  selector: 'app-weathersearch',
  templateUrl: './weathersearch.component.html',
  styleUrls: ['./weathersearch.component.scss'],
})
export class WeathersearchComponent {
  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private share: SharedDataService
  ) {}
  weatherinfo: any = [];
  name: string = '';
  private apiUrl = 'http://localhost:5260/api/Weather/city?city=';
  private baseUrl: string = 'http://localhost:5260/api/User/weather';
  ngOnInit() {
    this.name = this.share.getName();
  }
  checkWeather(location: string) {
    this.http.get(`${this.apiUrl}${location}`).subscribe(
      (data) => {
        this.weatherinfo = data;
        console.log(data);
      },
      (error) => {
        console.error('Error fetching weather data:', error);
      }
    );
    this.sendCityToApi(location);
  }

  sendCityToApi(city: string): void {
    // Replace with your API URL
    this.http.post(this.baseUrl, { city: city }).subscribe((response) => {
      console.log(response);
    });
  }

  logOut() {
    this.auth.signOut();
  }
  checkweather() {
    this.auth.gotoweather();
  }
}

