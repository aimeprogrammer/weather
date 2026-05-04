import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { UserStoreService } from '../../services/user-store.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
})
export class AdminDashboardComponent implements OnInit {
  stats: any = null;
  users: any[] = [];
  userRole: string = '';
  loading = false;
  error: string = '';
  searchTerm: string = '';

  constructor(
    private adminService: AdminService,
    private userStore: UserStoreService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Check if user is admin
    this.userStore.getRoleFromStore().subscribe((role: string) => {
      this.userRole = role;
      if (role !== 'Admin') {
        this.error = 'Access Denied: Admin privileges required';
        setTimeout(() => this.router.navigate(['/dashboard']), 2000);
        return;
      }

      this.loadDashboardData();
    });
  }

  loadDashboardData(): void {
    this.loading = true;

    // Load statistics
    this.adminService.getStats().subscribe({
      next: (data) => {
        this.stats = data;
      },
      error: (err) => {
        console.error('Error loading stats:', err);
      },
    });

    // Load detailed users info
    this.adminService.getUsersDetailed().subscribe({
      next: (data) => {
        this.users = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error loading dashboard data';
        this.loading = false;
        console.error('Error:', err);
      },
    });
  }

  get filteredUsers(): any[] {
    if (!this.searchTerm) {
      return this.users;
    }

    const term = this.searchTerm.toLowerCase();
    return this.users.filter(
      (user) =>
        user.username.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
    );
  }

  refreshData(): void {
    this.loadDashboardData();
  }
}

