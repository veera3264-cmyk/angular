import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  // You can also inject a custom Toast/Notification service here
  // const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'An unexpected error occurred.';

      if (error.error instanceof ErrorEvent) {
        // Client-side or network error
        errorMessage = `Network Error: ${error.error.message}`;
      } else {
        // Backend HTTP status code error
        switch (error.status) {
          case 401:
            errorMessage = 'Session expired. Please log in again.';
            // Return to the sign-in page when the server rejects the session.
            router.navigate(['/login']);
            break;
          case 403:
            errorMessage = 'You do not have permission to access this resource.';
            break;
          case 404:
            errorMessage = 'The requested resource was not found.';
            break;
          case 500:
            errorMessage = 'Internal server error. Please try again later.';
            break;
          default:
            errorMessage = `Error ${error.status}: ${error.message}`;
        }
      }

      // Display the error (e.g., toastService.showError(errorMessage))
      console.error('Global HTTP Error:', errorMessage);

      // Re-throw the error so individual components can still react if needed
      return throwError(() => new Error(errorMessage));
    })
  );
};