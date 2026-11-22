import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TimerService {
  private timerSub?: Subscription;

  private elapsedSecondsSubject = new BehaviorSubject<number>(0);
  elapsedSeconds$ = this.elapsedSecondsSubject.asObservable();

  start(): void {
    this.stop();

    this.timerSub = interval(1000).subscribe(() => {
      this.elapsedSecondsSubject.next(
        this.elapsedSecondsSubject.value + 1
      );
    });
  }

  stop(): void {
    this.timerSub?.unsubscribe();
    this.elapsedSecondsSubject.next(0);
  }
}