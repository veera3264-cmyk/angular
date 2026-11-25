import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, Observable, shareReplay, throwError } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  status: string;
  message: string;
  email: string;
}

export interface CurrentUser {
  email: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);
  private currentUserRequest$: Observable<CurrentUser> | null = null;

  private readonly apiUrl = 'http://localhost:8080/auth';

  login(loginRequest: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      loginRequest,
      {
        withCredentials: true
      }
    );
  }
  getCurrentUser(): Observable<CurrentUser> {
    if (this.currentUserRequest$ === null) {
      this.currentUserRequest$ = this.http.get<CurrentUser>(
        `${this.apiUrl}/me`,
        {
          withCredentials: true
        }
      ).pipe(
        catchError(error => {
          this.currentUserRequest$ = null;
          return throwError(() => error);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }

    return this.currentUserRequest$;
  }
  logout(): Observable<void> {
    this.currentUserRequest$ = null;
    return this.http.post<void>(
      `${this.apiUrl}/logout`,
      {},
      {
        withCredentials: true
      }
    );
  }
}