import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SharedDataService } from '../../services/sharing/shared-data.service';
import { WebglSceneService } from './webgl-scene.service';

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.scss'],
})
export class WelcomeComponent implements OnInit, AfterViewInit {
  @ViewChild('webglCanvas') webglCanvasRef!: ElementRef<HTMLCanvasElement>;
  
  Role: string = '';
  Name: string = '';
  showModal: boolean = false;
  hoveredIcon: string = '';
  currentTheme: 'cyberpunk' | 'gradient' | 'minimal' = 'cyberpunk';
  mouseX: number = 0;
  mouseY: number = 0;
  
  // Animation properties
  stats = [
    { icon: '🌍', value: 10000, label: 'Cities Covered' },
    { icon: '⚡', value: 99.9, label: 'Uptime %' },
    { icon: '📊', value: 500, label: 'Million Requests/Day' },
    { icon: '🎯', value: 98, label: 'Accuracy %' }
  ];
  
  displayedStats = [
    { icon: '🌍', value: 0, label: 'Cities Covered' },
    { icon: '⚡', value: 0, label: 'Uptime %' },
    { icon: '📊', value: 0, label: 'Million Requests/Day' },
    { icon: '🎯', value: 0, label: 'Accuracy %' }
  ];
  
  features = [
    { 
      icon: '⚡', 
      title: 'Realtime Updates',
      desc: 'Stay updated with minute-by-minute weather changes for your location.'
    },
    { 
      icon: '🌍', 
      title: 'Global Coverage',
      desc: 'We cover weather data for thousands of cities worldwide.'
    },
    { 
      icon: '🔮', 
      title: 'Forecasts & Predictions',
      desc: 'Get hourly, daily, and weekly forecasts with accurate insights.'
    },
    { 
      icon: '🔔', 
      title: 'Weather Alerts',
      desc: 'Receive instant notifications for severe weather conditions.'
    },
    { 
      icon: '❤️', 
      title: 'Favorites',
      desc: 'Save and monitor your favorite cities in one place.'
    },
    { 
      icon: '🌙', 
      title: 'Dark Mode',
      desc: 'Switch between light and dark themes for comfortable viewing.'
    }
  ];

constructor(
    private share: SharedDataService,
    private route: Router,
    private auth: AuthService,
    private webglService: WebglSceneService
  ) {}

  ngOnInit(): void {
    this.loadTheme();
    this.Role = this.share.getRole();
    this.Name = this.share.getName();
    
    if (!this.Role && this.auth.isLoggedIn()) {
      this.Role = this.auth.getRoleFromToken() || '';
    }
    
    if (!this.Name) {
      this.Name = this.auth.getFullNameFromToken() || 'User';
    }
    
    if (this.Role !== 'Admin' && this.Role !== 'User') {
      this.showModal = true;
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.animateCounters();
      this.initWebGL();
    }, 500);
  }

  initWebGL(): void {
    if (this.webglCanvasRef) {
      const canvas = this.webglCanvasRef.nativeElement;
      const width = window.innerWidth;
      const height = window.innerHeight;
      this.webglService.initScene(canvas, width, height);
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.webglCanvasRef) {
      this.webglService.resize(window.innerWidth, window.innerHeight);
    }
  }

  onHeroMouseMove(event: MouseEvent): void {
    this.webglService.onMouseMove(event);
  }

  animateCounters(): void {
    this.stats.forEach((stat, index) => {
      const duration = 2000;
      const steps = 50;
      const increment = stat.value / steps;
      const stepDuration = duration / steps;
      
      let current = 0;
      const interval = setInterval(() => {
        current += increment;
        if (current >= stat.value) {
          this.displayedStats[index].value = stat.value;
          clearInterval(interval);
        } else {
          this.displayedStats[index].value = Math.floor(current);
        }
      }, stepDuration);
    });
  }

  Weather(): void {
    this.route.navigate(['/weather']);
  }

  Forecast(): void {
    this.route.navigate(['/weather-forecast']);
  }

  gotoDashboard(): void {
    this.route.navigate(['/admin']);
  }

  logOut(): void {
    this.auth.logout();
    this.route.navigate(['/login']);
  }

  closeModal(): void {
    this.showModal = false;
  }

  // Enhanced Theme Switching
  setTheme(theme: 'cyberpunk' | 'gradient' | 'minimal'): void {
    this.currentTheme = theme;
    const welcomeContainer = document.querySelector('.welcome-container');
    if (welcomeContainer) {
      welcomeContainer.classList.remove('cyber-theme', 'gradient-theme', 'minimal-theme');
      welcomeContainer.classList.add(`${theme}-theme`);
      localStorage.setItem('weatherAppTheme', theme);
    }
  }

  // Load saved theme
  loadTheme(): void {
    const savedTheme = localStorage.getItem('weatherAppTheme') as 'cyberpunk' | 'gradient' | 'minimal' | null;
    if (savedTheme) {
      this.setTheme(savedTheme);
    } else {
      this.setTheme('cyberpunk');
    }
  }

  // Enhanced mouse tracking for parallax
  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    this.mouseX = event.clientX / window.innerWidth;
    this.mouseY = event.clientY / window.innerHeight;
    this.onHeroMouseMove(event);
  }

  // Scroll animations
  @HostListener('window:scroll', ['$event'])
  onScroll(): void {
    const elements = document.querySelectorAll('.card-3d, .feature-card, .stat-card');
    elements.forEach(element => {
      const rect = (element as HTMLElement).getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (isVisible) {
        (element as HTMLElement).style.opacity = '1';
      }
    });
  }
}


