import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, interval } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { CacheService } from './cache.service';
import { environment } from './environment.prod';

export interface WeatherData {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  temperature: number;
  temperatureFeelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  pressure: number;
  description: string;
  condition: string;
  icon: string;
  sunrise: number;
  sunset: number;
  cloudCover: number;
  visibility: number;
  uvIndex?: number;
  timestamp: number;
}

export interface ForecastData {
  date: string;
  temperature: number;
  temperatureMin: number;
  temperatureMax: number;
  humidity: number;
  windSpeed: number;
  description: string;
  condition: string;
  icon: string;
  precipitationChance: number;
}

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  // Current weather subject
  private weatherSubject = new BehaviorSubject<WeatherData | null>(null);
  public weather$ = this.weatherSubject.asObservable();

  // Forecast data subject
  private forecastSubject = new BehaviorSubject<ForecastData[]>([]);
  public forecast$ = this.forecastSubject.asObservable();

  // Loading and error states
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  private errorSubject = new Subject<string>();
  public error$ = this.errorSubject.asObservable();

  // API configuration
  private apiKey = environment.openWeatherMapApiKey; // Use environment variable
  private baseUrl = 'https://api.openweathermap.org';
  
  // Cache configuration
  private readonly WEATHER_CACHE_EXPIRY = 600000; // 10 minutes
  private readonly FORECAST_CACHE_EXPIRY = 3600000; // 1 hour for forecast
  private lastUpdateTime = 0;

  // Request debouncing
  private readonly WEATHER_UPDATE_DEBOUNCE = 5000; // 5 seconds

  // Legacy support
  private subject = new BehaviorSubject<any>([]);
  getUpdatedWeather = this.subject.asObservable();

  constructor(private http: HttpClient, private cacheService: CacheService) {}

  /**
   * Fetch weather data for given coordinates with automatic caching and error handling
   */
  public getWeatherByCoordinates(latitude: number, longitude: number): Observable<WeatherData> {
    this.loadingSubject.next(true);
    const cacheKey = `weather_${latitude}_${longitude}`;
    // Check cache first
    const cached = this.cacheService.get<WeatherData>(cacheKey);
    if (cached) { // CacheService handles expiry internally
      this.loadingSubject.next(false);
      return of(cached);
    }

    return this.http.get<any>(
      `${this.baseUrl}/data/2.5/weather`,
      {
        params: {
          lat: latitude.toString(),
          lon: longitude.toString(),
          appid: this.apiKey,
          units: 'metric'
        }
      }
    ).pipe(
      tap((data) => {
        const weather = this.parseWeatherData(data);
        this.weatherSubject.next(weather);
        this.cacheService.set(cacheKey, weather, this.WEATHER_CACHE_EXPIRY); // Use CacheService
        this.lastUpdateTime = Date.now();
        this.loadingSubject.next(false);
      }),
      catchError((error) => {
        console.error('Weather fetch error:', error);
        this.handleWeatherError(error);
        
        // Try to return cached data as fallback if API call fails
        const fallback = this.cacheService.get<WeatherData>(cacheKey);
        if (fallback) {
          this.errorSubject.next('Using cached weather data');
          return of(fallback);
        }
        
        this.loadingSubject.next(false);
        throw error;
      })
    );
  }

  /**
   * Fetch weather by city name (legacy support)
   */
  public getWeatherByCity(cityName = 'london'): Observable<WeatherData> {
    return this.http.get<any>(`${this.baseUrl}/data/2.5/weather`, {
      params: {
        q: cityName,
        appid: this.apiKey,
        units: 'metric'
      }
    }).pipe(
      tap((data) => {
        const weather = this.parseWeatherData(data);
        this.weatherSubject.next(weather);
        this.cacheService.set(`weather_city_${cityName.toLowerCase()}`, weather, this.WEATHER_CACHE_EXPIRY); // Cache by city name
        this.subject.next(weather);
      }),
      catchError((error) => {
        this.handleWeatherError(error);
        throw error;
      })
    );
  }

  /**
   * Fetch forecast data for given coordinates
   */
  public getForecastByCoordinates(latitude: number, longitude: number, days: number = 7): Observable<ForecastData[]> {
    const cacheKey = `forecast_${latitude}_${longitude}_${days}`;
    const cached = this.cacheService.get<ForecastData[]>(cacheKey);
    if (cached) { // CacheService handles expiry internally
      return of(cached); 
    }

    return this.http.get<any>(
      `${this.baseUrl}/data/2.5/forecast`,
      {
        params: {
          lat: latitude.toString(),
          lon: longitude.toString(),
          appid: this.apiKey,
          units: 'metric',
          cnt: (days * 8).toString() // 8 forecasts per day (3 hour intervals)
        }
      }
    ).pipe(
      tap((data) => {
        const forecast = this.parseForecastData(data);
        this.forecastSubject.next(forecast);
        this.cacheService.set(cacheKey, forecast, this.FORECAST_CACHE_EXPIRY); // Use CacheService
      }),
      catchError((error) => {
        console.error('Forecast fetch error:', error);
        const fallback = this.cacheService.get<ForecastData[]>(cacheKey);
        if (fallback) {
          this.errorSubject.next('Using cached forecast data');
          return of(fallback);
        }
        throw error;
      })
    );
  }

  /**
   * Parse raw OpenWeatherMap weather data
   */
  private parseWeatherData(data: any): WeatherData {
    return {
      city: data.name || 'Unknown',
      country: data.sys?.country || 'Unknown',
      latitude: data.coord.lat,
      longitude: data.coord.lon,
      temperature: Math.round(data.main.temp),
      temperatureFeelsLike: Math.round(data.main.feels_like),
      humidity: data.main.humidity,
      windSpeed: Math.round(data.wind.speed * 3.6), // Convert m/s to km/h
      windDirection: data.wind.deg || 0,
      pressure: data.main.pressure,
      description: data.weather[0].description,
      condition: data.weather[0].main,
      icon: data.weather[0].icon,
      sunrise: data.sys.sunrise * 1000,
      sunset: data.sys.sunset * 1000,
      cloudCover: data.clouds.all,
      visibility: Math.round(data.visibility / 1000), // Convert to km
      timestamp: Date.now()
    };
  }

  /**
   * Parse raw OpenWeatherMap forecast data
   */
  private parseForecastData(data: any): ForecastData[] {
    const forecasts: ForecastData[] = [];
    const processedDates = new Set<string>();

    data.list.forEach((item: any) => {
      const date = new Date(item.dt * 1000).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      // Only take one forecast per day (the first one)
      if (!processedDates.has(date)) {
        forecasts.push({
          date,
          temperature: Math.round(item.main.temp),
          temperatureMin: Math.round(item.main.temp_min),
          temperatureMax: Math.round(item.main.temp_max),
          humidity: item.main.humidity,
          windSpeed: Math.round(item.wind.speed * 3.6),
          description: item.weather[0].description,
          condition: item.weather[0].main,
          icon: item.weather[0].icon,
          precipitationChance: Math.round((item.pop || 0) * 100)
        });
        processedDates.add(date);
      }
    });

    return forecasts;
  }

  /**
   * Handle weather API errors with user-friendly messages
   */
  private handleWeatherError(error: any): void {
    let errorMsg = 'Failed to fetch weather data';

    if (error.status === 401) {
      errorMsg = 'Invalid API key. Please check configuration.';
    } else if (error.status === 404) {
      errorMsg = 'Location not found.';
    } else if (error.status === 429) {
      errorMsg = 'API rate limit exceeded. Please try again later.';
    } else if (error.status === 0 || error.type === 'error') {
      errorMsg = 'No internet connection. Using cached data.';
    }

    this.errorSubject.next(errorMsg);
  }

  /**
   * Check if weather data should be refreshed based on time
   */
  private isCacheValid(): boolean {
    // This method is now primarily for the `shouldRefresh` public method.
    // Internal caching logic uses CacheService which handles its own expiry.
    // We'll use the WEATHER_CACHE_EXPIRY for this check.
    return (Date.now() - this.lastUpdateTime) < this.WEATHER_CACHE_EXPIRY;
  }

  /**
   * Force refresh weather data
   */
  public refreshWeather(latitude: number, longitude: number): void {
    // Invalidate specific cache entries for current weather and forecast
    this.cacheService.remove(`weather_${latitude}_${longitude}`);
    this.cacheService.remove(`forecast_${latitude}_${longitude}_7`); // Assuming 7 days forecast
    this.lastUpdateTime = 0; // Reset last update time to force a new fetch
    this.getWeatherByCoordinates(latitude, longitude).subscribe();
  }

  /**
   * Get weather condition icon mapping
   */
  public getWeatherIcon(condition: string): string {
    const iconMap: { [key: string]: string } = {
      'Clear': '☀️',
      'Clouds': '☁️',
      'Rain': '🌧️',
      'Thunderstorm': '⛈️',
      'Drizzle': '🌦️',
      'Snow': '❄️',
      'Mist': '🌫️',
      'Smoke': '💨',
      'Haze': '🌫️',
      'Dust': '🌪️',
      'Fog': '🌫️',
      'Sand': '🏜️',
      'Ash': '🌋',
      'Squall': '💨',
      'Tornado': '🌪️'
    };
    return iconMap[condition] || '🌤️';
  }

  /**
   * Get current weather
   */
  public getCurrentWeather(latitude?: number, longitude?: number): WeatherData | null {
    // If coordinates are provided, try to get from cache, otherwise return current subject value
    return (latitude && longitude) ? this.cacheService.get<WeatherData>(`weather_${latitude}_${longitude}`) : this.weatherSubject.value;
  }

  /**
   * Check if data should be refreshed based on time
   */
  public shouldRefresh(): boolean {
    return (Date.now() - this.lastUpdateTime) > this.WEATHER_CACHE_EXPIRY;
  }

  /**
   * Clear all cached data
   */
  public clearAllWeatherCache(): void {
    this.cacheService.clear(); // Clear all application cache
    this.lastUpdateTime = 0;
  }
}

