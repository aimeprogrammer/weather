import { Component, OnInit } from '@angular/core';
import { AlertsService } from '../../services/alerts.service';
import { UserStoreService } from '../../services/user-store.service';

@Component({
  selector: 'app-weather-alerts',
  templateUrl: './weather-alerts.component.html',
  styleUrls: ['./weather-alerts.component.scss'],
})
export class WeatherAlertsComponent implements OnInit {
  alerts: any[] = [];
  userId: number | null = null;
  loading = false;
  showAddForm = false;

  newAlert = {
    city: '',
    alertType: '',
    condition: '',
    thresholdValue: '',
  };

  alertTypes = ['Temperature', 'Humidity', 'Wind Speed', 'Precipitation'];
  conditions = ['Greater Than', 'Less Than', 'Equal To'];

  constructor(private alertsService: AlertsService, private userStore: UserStoreService) {}

  ngOnInit(): void {
    this.userStore.getUserIdFromStore().subscribe((id: number | null) => {
      this.userId = id;
      if (this.userId) {
        this.loadAlerts();
      }
    });
  }

  loadAlerts(): void {
    if (this.userId) {
      this.loading = true;
      this.alertsService.getAlerts(this.userId).subscribe({
        next: (data) => {
          this.alerts = data;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading alerts:', err);
          this.loading = false;
        },
      });
    }
  }

  addAlert(): void {
    if (!this.newAlert.city.trim() || !this.newAlert.alertType) {
      alert('Please fill in all required fields');
      return;
    }

    if (this.userId) {
      this.alertsService
        .createAlert(
          this.userId,
          this.newAlert.city,
          this.newAlert.alertType,
          this.newAlert.condition,
          parseFloat(this.newAlert.thresholdValue)
        )
        .subscribe({
          next: () => {
            this.newAlert = {
              city: '',
              alertType: '',
              condition: '',
              thresholdValue: '',
            };
            this.showAddForm = false;
            this.loadAlerts();
          },
          error: (err) => {
            alert('Error creating alert');
          },
        });
    }
  }

  toggleAlert(alert: any): void {
    this.alertsService.updateAlert(alert.id, !alert.is_active).subscribe({
      next: () => {
        alert.is_active = !alert.is_active;
      },
      error: (err) => {
        alert('Error updating alert');
      },
    });
  }

  removeAlert(alertId: number): void {
    if (confirm('Remove this alert?')) {
      this.alertsService.removeAlert(alertId).subscribe({
        next: () => {
          this.loadAlerts();
        },
        error: (err) => {
          alert('Error removing alert');
        },
      });
    }
  }

  toggleAddForm(): void {
    this.showAddForm = !this.showAddForm;
  }
}

