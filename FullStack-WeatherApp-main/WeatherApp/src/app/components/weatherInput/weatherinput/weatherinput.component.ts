import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Route, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { SharedDataService } from '../../../services/sharing/shared-data.service';
@Component({
  selector: 'app-weatherinput',
  templateUrl: './weatherinput.component.html',
  styleUrls: ['./weatherinput.component.scss'],
})
export class WeatherinputComponent {
  weatherForm!: FormGroup;
  Role: string = '';
  Name: string = '';
  private apiUrl = 'http://localhost:5260/api/Weather/save';
  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private auth: AuthService,
    private share: SharedDataService,
    private route: Router
  ) {}

  ngOnInit(): void {
    this.Role = this.share.getRole();
    this.Name = this.share.getName();
    this.weatherForm = this.fb.group({
      City: ['', Validators.required],
      Temperature: ['', Validators.required],
      Condition: ['', Validators.required],
      Humidity: ['', Validators.required],
      WindSpeed: ['', Validators.required],
      Date: [new Date().toISOString().slice(0, 10), Validators.required],
    });
  }
  gotoDashboard() {
    this.route.navigate([`dashboard`]);
  }
  Forecast() {
    this.route.navigate(['forecast']);
  }

  onSubmit(): void {
    if (this.weatherForm.valid) {
      this.http.post<any>(this.apiUrl, this.weatherForm.value).subscribe(
        (response) => {
          console.log('Weather data saved successfully:', response);
          this.weatherForm.reset();
          alert('Successfully Saved Weather');
        },
        (error) => {
          console.error('Error saving weather data:', error);
        }
      );
    }
  }

  logOut() {
    this.auth.signOut();
  }

  checkweather() {
    this.auth.gotoweather();
  }
}

