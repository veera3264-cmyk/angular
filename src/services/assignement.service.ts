import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
export interface AssignedPurchase {
  id: number;
}

@Injectable({
  providedIn: 'root'
})
export class AssignmentService {

  private http = inject(HttpClient);

  // Use your actual Spring Boot base URL
  private readonly apiUrl = 'http://localhost:8080/auth/assignments';

  triggerAssignment(): Observable<AssignedPurchase[]> {
    return this.http.post<AssignedPurchase[]>(
      `${this.apiUrl}/auto-assign`,
      {}
    );
  }

  getMyAssignments(): Observable<AssignedPurchase[]> {
    return this.http.get<AssignedPurchase[]>(
      `${this.apiUrl}/my-purchases`
    );
  }
}