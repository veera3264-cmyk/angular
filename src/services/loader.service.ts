import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LoaderService {

  readonly isLoading = signal(false);
  private readonly minimumDisplayDuration = 600;
  private activeOperations = 0;
  private loadingStartedAt = 0;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private readonly hideResolvers: Array<() => void> = [];

  show(): void {
    this.activeOperations += 1;
    if (this.activeOperations === 1) {
      this.loadingStartedAt = Date.now();
      this.isLoading.set(true);
    }

    if (this.hideTimeout !== null) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  waitForMinimumDuration(): Promise<void> {
    const remainingDuration = Math.max(
      0,
      this.minimumDisplayDuration - (Date.now() - this.loadingStartedAt)
    );
    return new Promise(resolve => setTimeout(resolve, remainingDuration));
  }

  hide(): Promise<void> {
    if (this.activeOperations > 0) {
      this.activeOperations -= 1;
    }

    if (!this.isLoading()) {
      return Promise.resolve();
    }

    const hidden = new Promise<void>(resolve => this.hideResolvers.push(resolve));
    if (this.activeOperations === 0) {
      this.scheduleHide();
    }
    return hidden;
  }

  private scheduleHide(): void {
    if (this.hideTimeout !== null) {
      return;
    }

    const remainingDuration = Math.max(
      0,
      this.minimumDisplayDuration - (Date.now() - this.loadingStartedAt)
    );
    this.hideTimeout = setTimeout(() => {
      this.hideTimeout = null;
      if (this.activeOperations > 0) {
        return;
      }

      this.isLoading.set(false);
      this.hideResolvers.splice(0).forEach(resolve => resolve());
    }, remainingDuration);
  }
}