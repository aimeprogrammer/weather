import { Injectable, NgZone } from '@angular/core';
import { interval, Subject, BehaviorSubject, Subscription } from 'rxjs';
import { distinctUntilChanged, debounceTime, takeUntil } from 'rxjs/operators';
import { LocationService, LocationData } from './location.service';
import { WeatherService, WeatherData } from './weather.service';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class BackgroundUpdateService {
  // Update status
  private updateStatusSubject = new BehaviorSubject<{
    isRunning: boolean;
    lastUpdate: number;
    nextUpdate: number;
    strategy: 'time-based' | 'location-based' | 'hybrid';
  }>({
    isRunning: false,
    lastUpdate: 0,
    nextUpdate: 0,
    strategy: 'hybrid'
  });
  public updateStatus$ = this.updateStatusSubject.asObservable();

  // Update trigger
  private updateTriggerSubject = new Subject<'time' | 'location'>();

  // Configuration
  private readonly DEFAULT_TIME_BASED_INTERVAL = 600000; // 10 minutes
  private readonly MIN_INTERVAL_BETWEEN_UPDATES = 30000; // 30 seconds (for debouncing triggers)

  private timeBasedSubscription: Subscription | null = null;
  private destroy$ = new Subject<void>(); // For managing internal subscriptions
  
  private lastUpdateTime = 0;
  private isEnabled = true;
  private currentLocation: LocationData | null = null;

  // Battery and data optimization
  private useReducedFrequency = false;
  private readonly REDUCED_FREQUENCY_MULTIPLIER = 2; // 2x longer intervals

  constructor(
    private locationService: LocationService,
    private weatherService: WeatherService,
    private notificationService: NotificationService,
    private ngZone: NgZone
  ) {
    this.setupBackgroundUpdates();
  }

  /**
   * Setup hybrid background update strategy
   */
  private setupBackgroundUpdates(): void {
    // Listen to location changes (location-based updates)
    // This subscription should live as long as the service, so no takeUntil(this.destroy$) here
    this.locationService.location$
      .pipe(
        debounceTime(1000), // Debounce rapid location changes
        distinctUntilChanged((prev, curr) => {
          if (!prev || !curr) return false;
          return (
            prev.latitude === curr.latitude &&
            prev.longitude === curr.longitude
          );
        })
        // No takeUntil here, as this service is providedIn: 'root' and lives for the app's lifetime
      )
      .subscribe((location) => {
        if (location) {
          this.currentLocation = location;
          this.triggerWeatherUpdate('location');
        }
      }, (error) => {
        console.error('[Background Update] Location service error:', error);
      });

    // Initial setup of time-based updates
    this.setupTimeBasedInterval();

    // Handle update triggers
    this.updateTriggerSubject
      .pipe(
        debounceTime(this.MIN_INTERVAL_BETWEEN_UPDATES),
        takeUntil(this.destroy$) // Ensure this internal subscription is cleaned up if service is ever destroyed
      )
      .subscribe((source) => {
        this.performWeatherUpdate(source);
      });

    // Listen for visibility changes to pause/resume updates
    this.setupVisibilityListener();

    // Listen for online/offline status
    this.setupConnectivityListener();
  }

  /**
   * Sets up or restarts the time-based update interval.
   */
  private setupTimeBasedInterval(): void {
    // Clear any existing interval to prevent duplicates
    if (this.timeBasedSubscription) {
      this.timeBasedSubscription.unsubscribe();
    }

    const intervalDuration = this.useReducedFrequency
      ? this.DEFAULT_TIME_BASED_INTERVAL * this.REDUCED_FREQUENCY_MULTIPLIER
      : this.DEFAULT_TIME_BASED_INTERVAL;

    this.ngZone.runOutsideAngular(() => {
      this.timeBasedSubscription = interval(intervalDuration)
        .pipe(takeUntil(this.destroy$)) // Ensure this internal subscription is cleaned up
        .subscribe(() => {
          if (this.isEnabled) {
            this.triggerWeatherUpdate('time');
          }
        });
    });
    console.log(`[Background Update] Time-based updates set to ${intervalDuration / 60000} minutes.`);
  }

  /**
   * Trigger weather update
   */
  private triggerWeatherUpdate(source: 'time' | 'location'): void {
    // Check if minimum interval has passed since last *actual* update
    const now = Date.now();
    if (now - this.lastUpdateTime < this.MIN_INTERVAL_BETWEEN_UPDATES) {
      // console.log(`[Background Update] Skipping update from ${source} due to cooldown.`);
      return; // Skip too frequent updates
    }

    this.updateTriggerSubject.next(source);
  }

  /**
   * Perform actual weather update
   */
  private performWeatherUpdate(source: 'time' | 'location'): void {
    if (!this.isEnabled) {
      console.log(`[Background Update] Skipping ${source}-based update: updates are disabled.`);
      return;
    }

    const location = this.currentLocation || this.locationService.getLastKnownLocation();

    if (location) {
      this.weatherService
        .getWeatherByCoordinates(location.latitude, location.longitude)
        .pipe(takeUntil(this.destroy$)) // Ensure this internal subscription is cleaned up
        .subscribe(
          (weather) => {
            this.lastUpdateTime = Date.now();

            // Update status
            const status = this.updateStatusSubject.value;
            this.updateStatusSubject.next({
              ...status,
              isRunning: true,
              lastUpdate: this.lastUpdateTime,
              nextUpdate: this.lastUpdateTime + this.DEFAULT_TIME_BASED_INTERVAL // Use default for next update display
            });

            // Check weather conditions and send notifications
            this.notificationService.checkWeatherAndNotify(weather);

            // Log update
            console.log(`[Background Update] ${source}-based update completed at ${new Date().toLocaleTimeString()}`);
          },
          (error) => {
            console.error(`[Background Update] ${source}-based update failed:`, error);
            this.notificationService.sendCustomNotification(
              'Update Failed',
              'Weather update failed. Using cached data.',
              'warning'
            );
          }
        );
    } else {
      console.warn('[Background Update] Cannot perform update: no location available.');
      this.notificationService.sendCustomNotification(
        'Update Skipped',
        'No location available for background weather update.',
        'info'
      );
    }
  }

  /**
   * Setup visibility change listener (pause updates when tab is hidden)
   */
  private setupVisibilityListener(): void {
    this.ngZone.runOutsideAngular(() => {
      document.addEventListener('visibilitychange', () => {
        this.ngZone.run(() => {
          if (document.hidden) {
            console.log('[Background Update] Page hidden - pausing updates');
            this.isEnabled = false;
          } else {
            console.log('[Background Update] Page visible - resuming updates');
            this.isEnabled = true;
            // Immediately update when page becomes visible, if not on cooldown
            this.triggerWeatherUpdate('location');
          }
        });
      });
    });
  }

  /**
   * Setup connectivity listener (pause updates when offline)
   */
  private setupConnectivityListener(): void {
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('online', () => {
        this.ngZone.run(() => {
          console.log('[Background Update] Online - resuming updates');
          this.isEnabled = true;
          this.triggerWeatherUpdate('location');
        });
      });

      window.addEventListener('offline', () => {
        this.ngZone.run(() => {
          console.log('[Background Update] Offline - pausing updates');
          this.isEnabled = false;
          this.notificationService.sendCustomNotification(
            'Offline',
            'No internet connection. Using cached data.',
            'warning'
          );
        });
      });
    });
  }

  /**
   * Enable background updates
   */
  public enable(): void {
    this.isEnabled = true;
    console.log('[Background Update] Background updates enabled');
    this.setupTimeBasedInterval(); // Ensure interval is running
    // Perform immediate update, if not on cooldown
    this.triggerWeatherUpdate('location');
  }

  /**
   * Disable background updates
   */
  public disable(): void {
    this.isEnabled = false;
    if (this.timeBasedSubscription) {
      this.timeBasedSubscription.unsubscribe();
      this.timeBasedSubscription = null;
    }
    console.log('[Background Update] Background updates disabled');
  }

  /**
   * Check if background updates are enabled
   */
  public isBackgroundUpdatesEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Enable reduced frequency mode (battery/data saving)
   */
  public enableReducedFrequency(): void {
    this.useReducedFrequency = true;
    this.setupTimeBasedInterval(); // Restart interval with new frequency
    console.log('[Background Update] Reduced frequency mode enabled');
  }

  /**
   * Disable reduced frequency mode
   */
  public disableReducedFrequency(): void {
    this.useReducedFrequency = false;
    this.setupTimeBasedInterval(); // Restart interval with normal frequency
    console.log('[Background Update] Reduced frequency mode disabled');
  }

  /**
   * Trigger manual update
   */
  public manualUpdate(): Promise<WeatherData | null> {
    return new Promise((resolve) => {
      const location = this.currentLocation || this.locationService.getLastKnownLocation();

      if (location) {
        this.weatherService
          .getWeatherByCoordinates(location.latitude, location.longitude)
          .pipe(takeUntil(this.destroy$)) // Ensure this internal subscription is cleaned up
          .subscribe(
            (weather) => {
              this.lastUpdateTime = Date.now();
              console.log('[Background Update] Manual update completed');
              resolve(weather);
            },
            (error) => {
              console.error('[Background Update] Manual update failed:', error);
              this.notificationService.sendCustomNotification(
                'Manual Update Failed',
                'Could not perform manual weather update.',
                'danger'
              );
              resolve(null);
            }
          );
      } else {
        this.notificationService.sendCustomNotification(
          'Manual Update Failed',
          'No location available for manual weather update.',
          'warning'
        );
        resolve(null);
      }
    });
  }

  /**
   * Set custom update intervals (Note: This would require more complex refactoring
   * to dynamically change the interval observable. For now, it logs the request.)
   */
  public setCustomIntervals(timeInterval: number, locationInterval: number): void {
    console.log(`[Background Update] Requested intervals: time=${timeInterval}ms, location=${locationInterval}ms`);
    // To fully implement this, you would need to store these values and
    // re-call setupTimeBasedInterval with the new timeInterval.
    // Location-based interval is handled by debounceTime on locationService.location$.
  }

  /**
   * Get current update status
   */
  public getStatus(): {
    isRunning: boolean;
    lastUpdate: number;
    nextUpdate: number;
    strategy: 'time-based' | 'location-based' | 'hybrid';
  } {
    const status = this.updateStatusSubject.value;
    // Recalculate next update time based on current interval
    const currentInterval = this.useReducedFrequency
      ? this.DEFAULT_TIME_BASED_INTERVAL * this.REDUCED_FREQUENCY_MULTIPLIER
      : this.DEFAULT_TIME_BASED_INTERVAL;
    return {
      ...status,
      nextUpdate: status.lastUpdate + currentInterval
    };
  }

  /**
   * Get last update time
   */
  public getLastUpdateTime(): number {
    return this.lastUpdateTime;
  }

  /**
   * Get next scheduled update time
   */
  public getNextUpdateTime(): number {
    const currentInterval = this.useReducedFrequency
      ? this.DEFAULT_TIME_BASED_INTERVAL * this.REDUCED_FREQUENCY_MULTIPLIER
      : this.DEFAULT_TIME_BASED_INTERVAL;
    return this.lastUpdateTime + currentInterval;
  }

  /**
   * Check if update is needed (based on cache expiry)
   */
  public isUpdateNeeded(): boolean {
    return this.weatherService.shouldRefresh();
  }

  /**
   * Resume location tracking
   */
  public resumeLocationTracking(): void {
    this.locationService.resumeTracking();
    console.log('[Background Update] Location tracking resumed');
  }

  /**
   * Pause location tracking
   */
  public pauseLocationTracking(): void {
    this.locationService.stopTracking();
    console.log('[Background Update] Location tracking paused');
  }

/**
   * Cleanup on service destroy (though providedIn: 'root' means it's rarely destroyed)
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.timeBasedSubscription) {
      this.timeBasedSubscription.unsubscribe();
    }
  }
}

