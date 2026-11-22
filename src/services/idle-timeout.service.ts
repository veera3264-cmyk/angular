import { Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { fromEvent, merge, Subscription, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { AssignmentService } from './assignement.service';

@Injectable({
  providedIn: 'root',
})
export class IdleTimeoutService {
  private router = inject(Router);
  private ngZone = inject(NgZone);
  private authService = inject(AuthService);
  private assignmentService = inject(AssignmentService);

  // Set timeout duration in milliseconds (e.g., 10 minutes = 10 * 60 * 1000)
  private readonly IDLE_TIMEOUT_MS = 10 * 60 * 1000;
  private idleSubscription?: Subscription;


  startWatching(): void {
    // Stop any existing watcher before starting a new one
    this.stopWatching();

    // Run outside Angular's zone so frequent mousemove/scroll events 
    // do not trigger unnecessary change detection cycles
    this.ngZone.runOutsideAngular(() => {
      const activityEvents$ = merge(
        fromEvent(document, 'mousemove'),
        fromEvent(document, 'mousedown'),
        fromEvent(document, 'keydown'),
        fromEvent(document, 'touchstart'),
        fromEvent(document, 'scroll')
      );

      // Start the timer immediately, and restart it whenever an activity event fires
      this.idleSubscription = merge(timer(0), activityEvents$)
        .pipe(
          switchMap(() => timer(this.IDLE_TIMEOUT_MS))
        )
        .subscribe(() => {
          this.ngZone.run(() => this.logoutUser());
        });
    });
  }

  stopWatching(): void {
    this.idleSubscription?.unsubscribe();
  }

  private logoutUser(): void {
    this.stopWatching();

    this.assignmentService
      .unassignAllPurchases()
      .pipe(
        switchMap(() => this.authService.logout())
      )
      .subscribe({
        next: () => {
          sessionStorage.removeItem('triggerAutoAssignment');
          void this.router.navigate(['/'], {
            queryParams: { reason: 'inactivity' },
          });
        },
        error: (error) => {
          console.error('Auto logout failed', error);
          this.startWatching();
        },
      });
  }
}