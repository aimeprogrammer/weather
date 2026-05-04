import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject, interval } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CacheService } from './cache.service';
import { environment } from './environment.prod';

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  city?: string;
  country?: string;
}

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  // Location change detection
  private locationSubject = new BehaviorSubject<LocationData | null>(null);
  public location$ = this.locationSubject.asObservable();

  // Geolocation watch ID
  private watchId: number | null = null;
  private lastKnownLocation: LocationData | null = null;
  
  // Configuration
  private readonly SIGNIFICANT_DISTANCE_THRESHOLD = 1000; // meters
  private readonly TIME_BASED_UPDATE_INTERVAL = 600000; // 10 minutes
  private readonly LOCATION_TIMEOUT = 10000; // 10 seconds
  private readonly LOCATION_ACCURACY_THRESHOLD = 100; // meters
  
  // Error handling
  private errorSubject = new Subject<string>();
  public error$ = this.errorSubject.asObservable();

  constructor(private cacheService: CacheService) {
    this.initializeLocationTracking();
  }

  /**
   * Initialize location tracking with both time and location-based updates
   */
  private initializeLocationTracking(): void {
    // Check if geolocation is supported
    if (!navigator.geolocation) {
      this.errorSubject.next('Geolocation is not supported by your browser');
      return;
    }

    // Get initial location
    this.getCurrentLocation();

    // Set up time-based updates (every 10 minutes)
    this.setupTimeBasedUpdates();

    // Set up continuous location watching for significant changes
    this.watchLocationChanges();
  }

  /**
   * Get the current location (one-time request)
   */
  public getCurrentLocation(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const errorMsg = 'Geolocation is not available';
        this.errorSubject.next(errorMsg);
        reject(errorMsg);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const locationData = this.parseGeolocationPosition(position);
          this.lastKnownLocation = locationData;
          this.locationSubject.next(locationData);
          this.cacheService.set('lastKnownLocation', locationData); // Use CacheService
          resolve(locationData);
        },
        (error) => {
          this.handleLocationError(error);
          // Try to get cached location as fallback
          const cached = this.getCachedLocation();
          if (cached) {
            this.locationSubject.next(cached);
            resolve(cached);
          } else {
            reject(error);
          }
        },
        {
          enableHighAccuracy: true,
          timeout: this.LOCATION_TIMEOUT,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  /**
   * Watch for significant location changes (GPS tracking)
   */
  private watchLocationChanges(): void {
    if (!navigator.geolocation) {
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = this.parseGeolocationPosition(position);
        
        // Check if location change is significant
        if (this.isSignificantLocationChange(newLocation)) {
          this.lastKnownLocation = newLocation;
          this.locationSubject.next(newLocation);
          this.cacheService.set('lastKnownLocation', newLocation); // Use CacheService
        }
      },
      (error) => {
        this.handleLocationError(error);
      },
      {
        enableHighAccuracy: true,
        timeout: this.LOCATION_TIMEOUT,
        maximumAge: 0 // Always get fresh data
      }
    );
  }

  /**
   * Set up time-based location updates
   */
  private setupTimeBasedUpdates(): void {
    interval(this.TIME_BASED_UPDATE_INTERVAL)
      .subscribe(() => {
        this.getCurrentLocation().catch(err => {
          console.error('Time-based location update failed:', err);
        });
      });
  }

  /**
   * Check if location change is significant (more than threshold distance)
   */
  private isSignificantLocationChange(newLocation: LocationData): boolean {
    if (!this.lastKnownLocation) {
      return true;
    }

    const distance = this.calculateDistance(
      this.lastKnownLocation.latitude,
      this.lastKnownLocation.longitude,
      newLocation.latitude,
      newLocation.longitude
    );

    // Consider change significant if > 1km away or accuracy improved significantly
    return distance > this.SIGNIFICANT_DISTANCE_THRESHOLD ||
           (newLocation.accuracy < this.LOCATION_ACCURACY_THRESHOLD &&
            this.lastKnownLocation.accuracy > this.LOCATION_ACCURACY_THRESHOLD);
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in meters
  }

  /**
   * Parse geolocation position into LocationData format
   */
  private parseGeolocationPosition(position: GeolocationPosition): LocationData {
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      timestamp: position.timestamp
    };
  }

  /**
   * Handle geolocation errors
   */
  private handleLocationError(error: GeolocationPositionError): void {
    let errorMsg = '';

    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMsg = 'Location permission denied. Please enable location services.';
        break;
      case error.POSITION_UNAVAILABLE:
        errorMsg = 'Location information is unavailable.';
        break;
      case error.TIMEOUT:
        errorMsg = 'Location request timed out.';
        break;
      default:
        errorMsg = 'An unknown error occurred while retrieving location.';
    }

    this.errorSubject.next(errorMsg);
  }

  /**
   * Get cached location using CacheService
   */
  public getCachedLocation(): LocationData | null {
    return this.cacheService.get<LocationData>('lastKnownLocation');
  }

/**
   * Get the last known location (prioritizing in-memory, then cached)
   */
  public getLastKnownLocation(): LocationData | null {
    return this.lastKnownLocation || this.locationSubject.value || this.getCachedLocation();
  }

  /**
   * Reverse geocode coordinates to get city/country (using API call)
   */
  public async getReverseGeocodeData(latitude: number, longitude: number): Promise<{ city: string; country: string }> {
    try {
      // Using OpenWeatherMap Reverse Geocoding API
      const response = await fetch(
        `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${environment.openWeatherMapApiKey}`
      );
      
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0) {
          return {
            city: data[0].name || 'Unknown',
            country: data[0].country || 'Unknown'
          };
        }
      }
      return { city: 'Unknown', country: 'Unknown' };
    } catch (error) {
      console.warn('Reverse geocoding failed:', error);
      return { city: 'Unknown', country: 'Unknown' };
    }
  }

  /**
   * Stop tracking location changes
   */
  public stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  /**
   * Resume tracking after being stopped
   */
  public resumeTracking(): void {
    if (this.watchId === null) {
      this.watchLocationChanges();
    }
  }
}

