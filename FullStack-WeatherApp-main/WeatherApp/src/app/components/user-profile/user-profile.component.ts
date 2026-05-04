import { Component, OnInit } from '@angular/core';
import { ProfileService, UserProfile } from '../../services/profile.service';
import { UserStoreService } from '../../services/user-store.service';

@Component({
  selector: 'app-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.scss'],
})
export class UserProfileComponent implements OnInit {
  profile: UserProfile | null = null;
  userId: number | null = null;
  isEditing = false;
  loading = false;
  editForm: any = {};
  username: string = '';

  constructor(private profileService: ProfileService, private userStore: UserStoreService) {}

  ngOnInit(): void {
    this.userStore.getUserIdFromStore().subscribe((id: number | null) => {
      this.userId = id;
      if (this.userId) {
        this.loadProfile();
      }
    });

    this.userStore.getUsernameFromStore().subscribe((name: string) => {
      this.username = name;
    });
  }

  loadProfile(): void {
    if (this.userId) {
      this.loading = true;
      this.profileService.getProfile(this.userId).subscribe({
        next: (profile) => {
          this.profile = profile;
          this.editForm = { ...profile };
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading profile:', err);
          this.loading = false;
        },
      });
    }
  }

  toggleEditMode(): void {
    if (this.isEditing && this.profile) {
      this.editForm = { ...this.profile };
    }
    this.isEditing = !this.isEditing;
  }

  saveProfile(): void {
    if (this.userId && this.profile) {
      this.loading = true;
      this.profileService.updateProfile(this.userId, this.editForm).subscribe({
        next: () => {
          this.profile = { ...this.profile, ...this.editForm };
          this.isEditing = false;
          this.loading = false;
          alert('Profile updated successfully!');
        },
        error: (err) => {
          console.error('Error updating profile:', err);
          this.loading = false;
          alert('Error updating profile');
        },
      });
    }
  }

  toggleTheme(): void {
    if (this.userId && this.profile) {
      this.profileService.toggleTheme(this.userId, this.profile.theme).subscribe({
        next: () => {
          this.profile!.theme = this.profile!.theme === 'light' ? 'dark' : 'light';
          this.applyTheme();
        },
        error: (err) => console.error('Error toggling theme:', err),
      });
    }
  }

  applyTheme(): void {
    if (this.profile?.theme === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }

  cancelEdit(): void {
    this.isEditing = false;
    if (this.profile) {
      this.editForm = { ...this.profile };
    }
  }
}

