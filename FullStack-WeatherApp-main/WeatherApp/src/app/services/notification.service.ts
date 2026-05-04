import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { WeatherData } from './weather.service';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'danger';
  timestamp: number;
  read: boolean;
  actionUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  // Notification stream
  private notificationSubject = new Subject<Notification>();
  public notification$ = this.notificationSubject.asObservable();

  // Notification history
  private notificationHistory: Notification[] = [];
  private readonly MAX_HISTORY = 50;
  private readonly HISTORY_CACHE_KEY = 'notificationHistory';

  // Notification rules configuration
  private notificationRules = {
    rainAlert: {
      enabled: true,
      condition: (weather: WeatherData) => weather.condition === 'Rain' || weather.condition === 'Drizzle',
      title: '☔ Rain Alert',
      message: () => 'Take an umbrella - Rain is expected'
    },
    highTemperature: {
      enabled: true,
      condition: (weather: WeatherData) => weather.temperature > 35,
      title: '🔥 High Temperature Alert',
      message: (temp: number) => `Stay hydrated - Temperature is ${temp}°C`
    },
    thunderstorm: {
      enabled: true,
      condition: (weather: WeatherData) => weather.condition === 'Thunderstorm',
      title: '⛈️ Thunderstorm Warning',
      message: () => 'Severe storm warning - Stay indoors'
    },
    lowTemperature: {
      enabled: true,
      condition: (weather: WeatherData) => weather.temperature < 0,
      title: '❄️ Extreme Cold Alert',
      message: (temp: number) => `Wear warm clothes - Temperature is ${temp}°C`
    },
    snow: {
      enabled: true,
      condition: (weather: WeatherData) => weather.condition === 'Snow',
      title: '❄️ Snow Alert',
      message: () => 'Snow expected - Travel with caution'
    },
    highHumidity: {
      enabled: true,
      condition: (weather: WeatherData) => weather.humidity > 85,
      title: '💧 High Humidity',
      message: (humidity: number) => `Humidity is ${humidity}% - Potential for wet conditions`
    },
    highWindSpeed: {
      enabled: true,
      condition: (weather: WeatherData) => weather.windSpeed > 40,
      title: '💨 High Wind Speed',
      message: (wind: number) => `Wind speed: ${wind} km/h - Secure loose items`
    },
    lowVisibility: {
      enabled: true,
      condition: (weather: WeatherData) => weather.visibility < 1,
      title: '🌫️ Low Visibility',
      message: () => 'Poor visibility - Drive carefully'
    }
  };

  // Last notification time for rate limiting
  private lastNotificationTimes: { [key: string]: number } = {};
  private readonly NOTIFICATION_COOLDOWN = 3600000; // 1 hour

  constructor() {
    this.loadNotificationHistory();
    this.requestNotificationPermission();
  }

  /**
   * Check weather conditions and trigger appropriate notifications
   */
  public checkWeatherAndNotify(weather: WeatherData): void {
    Object.entries(this.notificationRules).forEach(([key, rule]: [string, any]) => {
      if (rule.enabled && rule.condition(weather)) {
        // Check cooldown period
        if (this.shouldNotify(key)) {
          const notification: Notification = {
            id: `${key}-${Date.now()}`,
            title: rule.title,
            message: rule.message(weather.temperature || weather.humidity || weather.windSpeed),
            type: this.getNotificationType(key),
            timestamp: Date.now(),
            read: false
          };

          this.sendNotification(notification);
          this.lastNotificationTimes[key] = Date.now();
        }
      }
    });
  }

  /**
   * Send notification and trigger system notification if available
   */
  private sendNotification(notification: Notification): void {
    // Add to history
    this.addToHistory(notification);

    // Broadcast to subscribers
    this.notificationSubject.next(notification);

    // Show browser notification if available
    this.showBrowserNotification(notification);

    // Log notification
    console.log(`[${notification.type.toUpperCase()}] ${notification.title}: ${notification.message}`);
  }

  /**
   * Show browser notification using Notification API
   */
  private showBrowserNotification(notification: Notification): void {
    if (!('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: this.getNotificationIcon(notification.type),
        tag: notification.id,
        requireInteraction: notification.type === 'danger'
      });
    }
  }

  /**
   * Get notification icon based on type
   */
  private getNotificationIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'info': '🔵',
      'warning': '🟡',
      'danger': '🔴'
    };
    return iconMap[type] || '🔵';
  }

  /**
   * Get notification type based on condition severity
   */
  private getNotificationType(key: string): 'info' | 'warning' | 'danger' {
    const severityMap: { [key: string]: 'info' | 'warning' | 'danger' } = {
      'rainAlert': 'info',
      'highTemperature': 'warning',
      'thunderstorm': 'danger',
      'lowTemperature': 'warning',
      'snow': 'warning',
      'highHumidity': 'info',
      'highWindSpeed': 'warning',
      'lowVisibility': 'warning'
    };
    return severityMap[key] || 'info';
  }

  /**
   * Check if notification should be sent (considering cooldown)
   */
  private shouldNotify(key: string): boolean {
    const lastTime = this.lastNotificationTimes[key] || 0;
    return (Date.now() - lastTime) > this.NOTIFICATION_COOLDOWN;
  }

  /**
   * Request browser notification permission
   */
  private requestNotificationPermission(): void {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  /**
   * Add notification to history
   */
  private addToHistory(notification: Notification): void {
    this.notificationHistory.unshift(notification);

    // Keep history size limited
    if (this.notificationHistory.length > this.MAX_HISTORY) {
      this.notificationHistory.pop();
    }

    // Persist to localStorage
    this.saveNotificationHistory();
  }

  /**
   * Get notification history
   */
  public getHistory(): Notification[] {
    return this.notificationHistory;
  }

  /**
   * Get unread notifications count
   */
  public getUnreadCount(): number {
    return this.notificationHistory.filter(n => !n.read).length;
  }

  /**
   * Mark notification as read
   */
  public markAsRead(id: string): void {
    const notification = this.notificationHistory.find(n => n.id === id);
    if (notification) {
      notification.read = true;
      this.saveNotificationHistory();
    }
  }

  /**
   * Mark all notifications as read
   */
  public markAllAsRead(): void {
    this.notificationHistory.forEach(n => n.read = true);
    this.saveNotificationHistory();
  }

  /**
   * Clear notification history
   */
  public clearHistory(): void {
    this.notificationHistory = [];
    this.saveNotificationHistory();
  }

  /**
   * Save notification history to localStorage
   */
  private saveNotificationHistory(): void {
    try {
      localStorage.setItem(this.HISTORY_CACHE_KEY, JSON.stringify(this.notificationHistory));
    } catch (e) {
      console.warn('Failed to save notification history:', e);
    }
  }

  /**
   * Load notification history from localStorage
   */
  private loadNotificationHistory(): void {
    try {
      const cached = localStorage.getItem(this.HISTORY_CACHE_KEY);
      if (cached) {
        this.notificationHistory = JSON.parse(cached);
      }
    } catch (e) {
      console.warn('Failed to load notification history:', e);
      this.notificationHistory = [];
    }
  }

  /**
   * Enable/disable specific notification rules
   */
  public enableNotificationRule(key: string): void {
    if (this.notificationRules[key as keyof typeof this.notificationRules]) {
      (this.notificationRules[key as keyof typeof this.notificationRules] as any).enabled = true;
    }
  }

  /**
   * Disable specific notification rule
   */
  public disableNotificationRule(key: string): void {
    if (this.notificationRules[key as keyof typeof this.notificationRules]) {
      (this.notificationRules[key as keyof typeof this.notificationRules] as any).enabled = false;
    }
  }

  /**
   * Get all notification rules
   */
  public getNotificationRules(): { [key: string]: any } {
    return this.notificationRules;
  }

  /**
   * Send custom notification
   */
  public sendCustomNotification(title: string, message: string, type: 'info' | 'warning' | 'danger' = 'info'): void {
    const notification: Notification = {
      id: `custom-${Date.now()}`,
      title,
      message,
      type,
      timestamp: Date.now(),
      read: false
    };

    this.sendNotification(notification);
  }

/**
   * Set custom notification rule
   */
  public addCustomRule(key: string, rule: any): void {
    this.notificationRules[key as keyof typeof this.notificationRules] = rule;
  }
}

