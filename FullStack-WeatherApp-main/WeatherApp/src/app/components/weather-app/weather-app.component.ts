import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject, Subscription, combineLatest } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { AuthService } from '../../services/auth.service';
import { WeatherService, WeatherData, ForecastData } from '../../services/weather.service';
import { LocationService, LocationData } from '../../services/location.service';
import { NotificationService, Notification } from '../../services/notification.service';
import { BackgroundUpdateService } from '../../services/background-update.service';
import { CacheService } from '../../services/cache.service';
import { SharedDataService } from '../../services/sharing/shared-data.service';
import { environment } from '../../services/environment.prod';

@Component({
  selector: 'app-weather-app',
  templateUrl: './weather-app.component.html',
  styleUrls: ['./weather-app.component.scss'],
})
export class WeatherAppComponent implements OnInit, OnDestroy {
  // User data
  Role: string = '';
  Name: string = '';

  // Weather data
  currentWeather: WeatherData | null = null;
  forecast: ForecastData[] = [];
  location: LocationData | null = null;

  // UI state
  isLoading = false;
  error: string | null = null;
  notifications: Notification[] = [];
  showNotifications = false;
  unreadCount = 0;

  // Update status
  isAutoUpdateEnabled = true;
  lastUpdateTime = 0;
  nextUpdateTime = 0;

  // UI data
  weatherIcon = '🌤️';
  today = Date.now();

  // Additional properties needed by template
  city: string = '';
  country: string = '';
  currentTemp: number = 0;
  feels_like: number = 0;
  minTemp: number = 0;
  maxTemp: number = 0;
  condition: string = '';
  sunrise: string = '';
  sunset: string = '';
  localTime: string = '';
  latitude: number = 0;
  longitude: number = 0;
  Url: string = '';

  // Subscriptions
  private destroy$ = new Subject<void>();
  private apiUrl = environment.backendUrl + '/api/Weather/save'; // Use environment variable

  constructor(
    private weatherService: WeatherService,
    private locationService: LocationService,
    private notificationService: NotificationService,
    private backgroundUpdateService: BackgroundUpdateService,
    private cacheService: CacheService,
    private auth: AuthService,
    private http: HttpClient,
    private share: SharedDataService,
    private route: Router
  ) {}

  ngOnInit(): void {
    // Get user info
    this.Role = this.share.getRole();
    this.Name = this.share.getName();

    // Initialize smart weather app
    this.initializeSmartWeatherApp();
  }

  /**
   * Initialize the smart weather application with all features
   */
  private initializeSmartWeatherApp(): void {
    // 1. Get user's current location (with permission handling)
    this.getUserLocation();

    // 2. Subscribe to weather updates
    this.subscribeToWeatherUpdates();

    // 3. Subscribe to location changes
    this.subscribeToLocationChanges();

    // 4. Subscribe to notifications
    this.subscribeToNotifications();

    // 5. Subscribe to background update status
    this.subscribeToBackgroundUpdateStatus();

    // 6. Listen to location and weather services for automatic updates
    this.setupAutoUpdateStrategy();

    // 7. Enable background updates
    this.backgroundUpdateService.enable();
  }

  /**
   * Get user's current location
   */
  private getUserLocation(): void {
    this.isLoading = true;

    this.locationService
      .getCurrentLocation()
      .then((location) => {
        this.location = location;

        // Get city and country using reverse geocoding
        this.locationService
          .getReverseGeocodeData(location.latitude, location.longitude)
          .then((geocode) => {
            if (this.location) {
              this.location.city = geocode.city;
              this.location.country = geocode.country;
            }
          });

        // Fetch weather for this location
        this.fetchWeatherForLocation(location);
      })
      .catch((error) => {
        console.error('Location error:', error);
        this.handleLocationError(error);

        // Try to use last known location or cached location
        const lastLocation = this.locationService.getLastKnownLocation();
        if (lastLocation) {
          this.location = lastLocation;
          this.fetchWeatherForLocation(lastLocation);
        } else {
          this.error = 'Unable to determine location. Using cached data.';
          this.isLoading = false;
        }
      });
  }

/**
   * Fetch weather data for given location
   */
  private fetchWeatherForLocation(location: LocationData): void {
    this.weatherService
      .getWeatherByCoordinates(location.latitude, location.longitude)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (weather) => {
          this.currentWeather = weather;
          this.weatherIcon = this.weatherService.getWeatherIcon(weather.condition);
          this.lastUpdateTime = Date.now();
          this.isLoading = false;
          // Clear any previous errors on successful fetch
          this.error = null;

          // Update UI display properties
          this.updateWeatherDisplay(weather);

          // Fetch forecast
          this.fetchForecast(location);

          // Save weather to backend
          this.saveWeatherToBackend(weather);
        },
        (error) => {
          console.error('Weather fetch error:', error);
          this.isLoading = false;
          // Attempt to use cached data as fallback
          if (this.weatherService.getCurrentWeather()) {
            this.error = 'Failed to fetch live weather. Displaying cached data.';
            this.notificationService.sendCustomNotification('Weather Error', this.error, 'warning');
          }
          this.handleWeatherError(error);
        }
      );
  }

/**
   * Update all display properties from weather data
   */
  private updateWeatherDisplay(weather: WeatherData): void {
    if (weather) {
      this.city = weather.city || '';
      this.country = weather.country || '';
      this.currentTemp = Math.round(weather.temperature);
      this.feels_like = Math.round(weather.temperatureFeelsLike);
      this.minTemp = Math.round(weather.temperature - 3); // Approximate min
      this.maxTemp = Math.round(weather.temperature + 3); // Approximate max
      this.condition = weather.description || weather.condition || '';
      this.latitude = weather.latitude;
      this.longitude = weather.longitude;
      
// Format sunrise/sunset times (already in ms from API)
      if (weather.sunrise) {
        this.sunrise = new Date(weather.sunrise).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        });
      } else {
        this.sunrise = '--:--';
      }
      if (weather.sunset) {
        this.sunset = new Date(weather.sunset).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit'
        });
      } else {
        this.sunset = '--:--';
      }
      
// Set local time
      this.localTime = new Date().toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      // Set weather icon URL
      this.Url = weather.icon ? `http://openweathermap.org/img/wn/${weather.icon}@2x.png` : '';
    }
  }

  /**
   * Fetch forecast data
   */
  private fetchForecast(location: LocationData): void {
    this.weatherService
      .getForecastByCoordinates(location.latitude, location.longitude, 7)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (forecast) => {
          this.forecast = forecast;
        },
        (error) => {
          console.error('Forecast fetch error:', error);
        }
      );
  }

  /**
   * Setup auto-update strategy combining time and location-based updates
   */
  private setupAutoUpdateStrategy(): void {
    // Listen to combined location and weather updates
    combineLatest([
      this.locationService.location$,
      this.weatherService.loading$
    ])
      .pipe(takeUntil(this.destroy$))
      .subscribe(([location, isLoading]) => {
        if (location && !isLoading && this.isAutoUpdateEnabled) {
          // Only refresh if weather service indicates a refresh is needed based on its cache expiry
          // Check if we should refresh based on cache expiry
          if (this.weatherService.shouldRefresh()) {
            this.refreshWeather();
          }
        }
      });
  }

  /**
   * Subscribe to weather data updates
   */
  private subscribeToWeatherUpdates(): void {
    this.weatherService.weather$
      .pipe(takeUntil(this.destroy$))
      .subscribe((weather) => {
        if (weather) {
          this.currentWeather = weather;
          this.weatherIcon = this.weatherService.getWeatherIcon(weather.condition);
          this.error = null; // Clear error on successful weather update

          // Check weather conditions and trigger notifications
          if (this.isAutoUpdateEnabled) {
            this.notificationService.checkWeatherAndNotify(weather);
          }
        }
      });

    this.weatherService.loading$
      .pipe(takeUntil(this.destroy$))
      .subscribe((isLoading) => {
        this.isLoading = isLoading;
      });

    this.weatherService.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe((error) => {
        console.error('Weather service error:', error); // Changed to error for severity
        this.error = error;
      });
  }

  /**
   * Subscribe to location changes
   */
  private subscribeToLocationChanges(): void {
    this.locationService.location$
      .pipe(takeUntil(this.destroy$))
      .subscribe((location) => {
        if (location) {
          this.location = location;

          // Auto-fetch weather on significant location change
          // This will also clear errors if successful
          this.fetchWeatherForLocation(location);
        }
      });

    this.locationService.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe((error) => {
        console.warn('Location service error:', error);
      });
  }

  /**
   * Subscribe to notifications
   */
  private subscribeToNotifications(): void {
    this.notificationService.notification$
      .pipe(takeUntil(this.destroy$))
      .subscribe((notification) => {
        this.notifications.unshift(notification);

        // Keep only last 10 notifications in memory
        if (this.notifications.length > 10) {
          this.notifications.pop();
        }

        this.unreadCount = this.notificationService.getUnreadCount();
      });
  }

  /**
   * Subscribe to background update status
   */
  private subscribeToBackgroundUpdateStatus(): void {
    this.backgroundUpdateService.updateStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe((status) => {
        this.lastUpdateTime = status.lastUpdate;
        this.nextUpdateTime = status.nextUpdate;
      });
  }

  /**
   * Handle location errors
   */
  private handleLocationError(error: any): void {
    let errorMsg = 'Location error occurred';

    if (error.code === 1) {
      errorMsg = 'Location permission denied. Enable location in settings.';
    } else if (error.code === 2) {
      errorMsg = 'Location unavailable.';
    } else if (error.code === 3) {
      errorMsg = 'Location request timed out.';
    }

    this.error = errorMsg;
    this.notificationService.sendCustomNotification(
      'Location Error',
      errorMsg,
      'warning'
    );
  }

  /**
   * Handle weather fetch errors
   */
  private handleWeatherError(error: any): void {
    let errorMsg = 'Failed to fetch weather data';

    if (error.status === 0) {
      errorMsg = 'No internet connection. Using cached data.';
    } else if (error.status === 404) {
      errorMsg = 'Location not found.';
    } else if (error.status === 401 || error.status === 403) {
      errorMsg = 'API authentication failed.';
    }
    // If there's a current weather, don't overwrite the error with a generic one if it's just a temporary fetch issue

    this.error = errorMsg;
    this.isLoading = false;
  }

  /**
   * Save weather data to backend
   */
  private saveWeatherToBackend(weather: WeatherData): void {
    const data = {
      city: weather.city,
      temperature: weather.temperature,
      condition: weather.description,
      humidity: weather.humidity,
      windSpeed: weather.windSpeed,
      date: new Date().toISOString().slice(0, 10),
      latitude: weather.latitude,
      longitude: weather.longitude
    };

    this.http.post(this.apiUrl, data)
      .pipe(takeUntil(this.destroy$)) // Add takeUntil for consistent cleanup
      .subscribe(
      (response) => {
        console.log('Weather saved to backend:', response);
      }, 
      (error) => {
        console.warn('Failed to save weather to backend:', error);
      }
    );
  }

  /**
   * Refresh weather data manually
   */
  public refreshWeather(): void {
    if (this.location) {
      this.isLoading = true; // Show loading indicator during manual refresh
      this.error = null; // Clear previous errors
      this.fetchWeatherForLocation(this.location);
    } else {
      this.notificationService.sendCustomNotification('Refresh Failed', 'Cannot refresh without a known location.', 'warning');
    }
  }

  /**
   * Search weather for specific city
   */
  public searchCity(cityName: string): void {
    if (!cityName.trim()) {
      return;
    }

    this.isLoading = true;

    this.weatherService
      .getWeatherByCity(cityName)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (weather) => {
          this.currentWeather = weather;
          this.weatherIcon = this.weatherService.getWeatherIcon(weather.condition);
          this.isLoading = false;
          this.error = null;

          // Update location data
          this.location = {
            latitude: weather.latitude,
            longitude: weather.longitude,
            accuracy: 0,
            timestamp: Date.now(),
            city: weather.city,
            country: weather.country
          };

          // Fetch forecast for new location
          this.fetchForecast(this.location);
        },
        (error) => {
          console.error('City search error:', error);
          this.isLoading = false;
          const errorMessage = `Could not find weather for "${cityName}" or an error occurred.`;
          this.error = errorMessage;
          this.notificationService.sendCustomNotification('City Search Failed', errorMessage, 'danger');
        }
      );
  }

  /**
   * Toggle auto-update
   */
  public toggleAutoUpdate(): void {
    this.isAutoUpdateEnabled = !this.isAutoUpdateEnabled;

    if (this.isAutoUpdateEnabled) {
      this.backgroundUpdateService.enable();
      this.refreshWeather();
    } else {
      this.backgroundUpdateService.disable();
    }
  }

  /**
   * Toggle notifications
   */
  public toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  /**
   * Mark notification as read
   */
  public markNotificationAsRead(id: string): void {
    this.notificationService.markAsRead(id);
    this.unreadCount = this.notificationService.getUnreadCount();
  }

  /**
   * Clear all notifications
   */
  public clearNotifications(): void {
    this.notificationService.clearHistory();
    this.notifications = [];
    this.unreadCount = 0;
  }

  /**
   * Get formatted time
   */
  public getFormattedTime(timestamp: number): string {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

/**
   * Navigate functions
   */
  public gotoDashboard(): void {
    this.route.navigate(['/admin']);
  }

  public goToForecast(): void {
    this.route.navigate(['/weather-forecast']);
  }

  public goToFavorites(): void {
    this.route.navigate(['/favorites']);
  }

  public logOut(): void {
    this.auth.logout();
    this.route.navigate(['/login']);
  }

  // Additional methods needed by template
  public Forecast(): void {
    this.goToForecast();
  }

  public ForecastDb(): void {
    this.route.navigate(['/forecast']);
  }

  public EnterWeather(): void {
    this.route.navigate(['/weatherinput']);
  }

  public checkWeather(location: string): void {
    if (location) {
      this.searchCity(location);
    }
  }

  public saveWeatherData(): void {
    if (this.currentWeather) {
      this.saveWeatherToBackend(this.currentWeather);
    }
  }

  /**
   * Cleanup on component destroy
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();

    // Stop location tracking
    this.locationService.stopTracking();

    // Disable background updates
    this.backgroundUpdateService.disable();
  }
}

