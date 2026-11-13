import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { IdleTimeoutService } from '../services/idle-timeout.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements  OnDestroy {
  protected readonly title = signal('dashboard');
  private idleService = inject(IdleTimeoutService);
  private authService = inject(AuthService);
  private router = inject(Router);

  // ngOnInit(): void {
  //   if (window.location.pathname.includes('/login')) {
  //     return;
  //   }
  //   this.authService.getCurrentUser().subscribe({
  //     next: () => this.idleService.startWatching(),
  //     error: () => {
  //       this.idleService.stopWatching();
  //       this.router.navigate(['/login']);
  //     }
  //   });
  // }

  ngOnDestroy(): void {
    this.idleService.stopWatching();
  }
}