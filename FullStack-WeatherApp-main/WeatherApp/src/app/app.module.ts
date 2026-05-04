import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './components/login/login.component';
import { SignupComponent } from './components/signup/signup.component';
import { HttpClientModule } from '@angular/common/http';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { WeatherAppComponent } from './components/weather-app/weather-app.component';
import { ForecastComponent } from './components/forecast/forecast.component';
import { WelcomeComponent } from './components/welcome/welcome.component';
import { WeatherinputComponent } from './components/weatherInput/weatherinput/weatherinput.component';
import { WeathersearchComponent } from './components/weathersearch/weathersearch.component';

// New components
import { FavoritesComponent } from './components/favorites/favorites.component';
import { CityHistoryComponent } from './components/city-history/city-history.component';
import { WeatherAlertsComponent } from './components/weather-alerts/weather-alerts.component';
import { UserProfileComponent } from './components/user-profile/user-profile.component';
import { WeatherForecastComponent } from './components/weather-forecast/weather-forecast.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';

// WebGL Components
import { WeatherIcon3DComponent } from './components/welcome/weather-icon-3d.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    SignupComponent,
    DashboardComponent,
    WeatherAppComponent,
    ForecastComponent,
    WelcomeComponent,
    WeatherinputComponent,
    WeathersearchComponent,
    // New components
    FavoritesComponent,
    CityHistoryComponent,
    WeatherAlertsComponent,
    UserProfileComponent,
    WeatherForecastComponent,
    AdminDashboardComponent,
    // WebGL Components
    WeatherIcon3DComponent,
  ],
  imports: [BrowserModule, AppRoutingModule, ReactiveFormsModule, FormsModule, HttpClientModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}

