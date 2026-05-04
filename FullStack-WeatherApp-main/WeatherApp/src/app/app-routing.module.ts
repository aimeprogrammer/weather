import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { SignupComponent } from './components/signup/signup.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AuthGuard } from './guards/auth.guard';
import { WeatherAppComponent } from './components/weather-app/weather-app.component';
import { AdminGuard } from './guards/Admin/admin.guard';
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

const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'weatherinput', component: WeatherinputComponent },
  {
    path: 'weatherretrive',
    component: WeathersearchComponent,
    canActivate: [AuthGuard],
  },
  { path: 'welcome', component: WelcomeComponent, canActivate: [AuthGuard] },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AdminGuard, AuthGuard],
  },
  {
    path: 'weather',
    component: WeatherAppComponent,
    canActivate: [AuthGuard],
  },
  { path: 'forecast', component: ForecastComponent, canActivate: [AuthGuard] },

  // New routes
  {
    path: 'favorites',
    component: FavoritesComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'history',
    component: CityHistoryComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'alerts',
    component: WeatherAlertsComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'profile',
    component: UserProfileComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'weather-forecast',
    component: WeatherForecastComponent,
    canActivate: [AuthGuard],
  },
  {
    path: 'admin',
    component: AdminDashboardComponent,
    canActivate: [AuthGuard],
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}

