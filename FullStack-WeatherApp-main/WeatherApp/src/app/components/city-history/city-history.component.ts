import { Component, OnInit } from '@angular/core';
import { HistoryService } from '../../services/history.service';
import { UserStoreService } from '../../services/user-store.service';

@Component({
  selector: 'app-city-history',
  templateUrl: './city-history.component.html',
  styleUrls: ['./city-history.component.scss'],
})
export class CityHistoryComponent implements OnInit {
  history: any[] = [];
  userId: number | null = null;
  loading = false;
  sortBy: 'recent' | 'frequent' = 'recent';

  constructor(private historyService: HistoryService, private userStore: UserStoreService) {}

  ngOnInit(): void {
    this.userStore.getUserIdFromStore().subscribe((id: number | null) => {
      this.userId = id;
      if (this.userId) {
        this.loadHistory();
      }
    });
  }

  loadHistory(): void {
    if (this.userId) {
      this.loading = true;
      this.historyService.getHistory(this.userId).subscribe({
        next: (data) => {
          this.history = data;
          this.sortHistory();
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading history:', err);
          this.loading = false;
        },
      });
    }
  }

  sortHistory(): void {
    if (this.sortBy === 'frequent') {
      this.history.sort((a, b) => b.search_count - a.search_count);
    } else {
      this.history.sort((a, b) => new Date(b.last_searched).getTime() - new Date(a.last_searched).getTime());
    }
  }

  removeFromHistory(historyId: number): void {
    if (confirm('Remove this city from history?')) {
      this.historyService.removeFromHistory(historyId).subscribe({
        next: () => {
          this.loadHistory();
        },
        error: (err) => {
          alert('Error removing from history');
        },
      });
    }
  }

  changeSortOrder(): void {
    this.sortBy = this.sortBy === 'recent' ? 'frequent' : 'recent';
    this.sortHistory();
  }

  clearAllHistory(): void {
    if (confirm('Clear all search history? This cannot be undone.')) {
      this.history.forEach((item) => {
        this.historyService.removeFromHistory(item.id).subscribe();
      });
      this.history = [];
    }
  }
}

