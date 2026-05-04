import { Component } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { UserStoreService } from '../../services/user-store.service';
import { Router } from '@angular/router';
import { SharedDataService } from '../../services/sharing/shared-data.service';
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  users: any = [];
  weatherreport: any = [];
  name: string = '';
  weatherData: any = [];

  constructor(
    private auth: AuthService,
    private api: ApiService,
    private userStore: UserStoreService,
    private router: Router,
    private share: SharedDataService
  ) {}

  ngOnInit() {
    this.report();
    this.loadWeatherData();
    this.api.getUsers().subscribe((res) => {
      this.users = res;
      this.name = this.share.getName();
      console.log(res);
    });
  }
  report() {
    this.api.getWeatherStats().subscribe((res) => {
      this.weatherreport = res;
      console.log(res);
    });
  }
  logOut() {
    this.auth.signOut();
  }
  checkweather() {
    this.auth.gotoweather();
  }
  Toggle(userName: string) {
    this.auth.toggleRole(userName).subscribe(
      (response) => {
        console.log(response.message);
        // Update the user's role in the component after toggling

        this.api.getUsers().subscribe((res) => {
          this.users = res;
          this.name = this.share.getName();
          console.log(res);
        });
      },
      (error) => {
        console.error('Error toggling role:', error);
      }
    );
  }

  loadWeatherData(): void {
    this.api.getWeatherHistory().subscribe(
      (data) => {
        this.weatherData = data;
        console.log('Weather data retrieved successfully:', data);
      },
      (error) => {
        console.error('Error retrieving weather data:', error);
      }
    );
  }
}

