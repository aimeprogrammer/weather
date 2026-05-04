import { Component, OnInit } from '@angular/core';
import { FavoritesService } from '../../services/favorites.service';
import { WeatherService } from '../../services/weather.service';
import { UserStoreService } from '../../services/user-store.service';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.component.html',
  styleUrls: ['./favorites.component.scss'],
})
export class FavoritesComponent implements OnInit {
  favorites: any[] = [];
  userId: number | null = null;
  newCity: string = '';
  newCountry: string = '';
  showAddForm = false;
  loading = false;
  weatherData: any = {};

  constructor(
    private favoritesService: FavoritesService,
    private weatherService: WeatherService,
    private userStore: UserStoreService
  ) {}

  ngOnInit(): void {
    this.userStore.getUserIdFromStore().subscribe((id: number | null) => {
      this.userId = id;
      if (this.userId) {
        this.loadFavorites();
      }
    });
  }

  loadFavorites(): void {
    if (this.userId) {
      this.loading = true;
      this.favoritesService.getFavorites(this.userId).subscribe({
        next: (data) => {
          this.favorites = data;
          this.loadWeatherForFavorites();
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading favorites:', err);
          this.loading = false;
        },
      });
    }
  }

  loadWeatherForFavorites(): void {
    this.favorites.forEach((favorite) => {
      this.weatherService.getWeatherByCity(favorite.city).subscribe({
        next: (weather) => {
          this.weatherData[favorite.city] = weather;
        },
        error: (err) => console.error('Error loading weather:', err),
      });
    });
  }

  addFavorite(): void {
    if (!this.newCity.trim()) {
      alert('Please enter a city name');
      return;
    }

    if (this.userId) {
      this.favoritesService
        .addFavorite(this.userId, this.newCity, this.newCountry || 'Unknown')
        .subscribe({
          next: () => {
            this.newCity = '';
            this.newCountry = '';
            this.showAddForm = false;
            this.loadFavorites();
          },
          error: (err) => {
            alert(err.error.message || 'Error adding favorite');
          },
        });
    }
  }

  removeFavorite(favoriteId: number): void {
    if (confirm('Are you sure you want to remove this favorite?')) {
      this.favoritesService.removeFavorite(favoriteId).subscribe({
        next: () => {
          this.loadFavorites();
        },
        error: (err) => {
          alert('Error removing favorite');
        },
      });
    }
  }

  toggleAddForm(): void {
    this.showAddForm = !this.showAddForm;
  }

  getWeatherForCity(city: string): any {
    return this.weatherData[city];
  }
}

