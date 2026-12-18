import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
export interface AssignedPurchase {
  id: number;
}

export interface AssignmentUser {
  id: number;
  username: string;
  email: string;
  role: string;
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
      {},
      {
        withCredentials: true
      }
    );
  }

  getMyAssignments(): Observable<AssignedPurchase[]> {
    return this.http.get<AssignedPurchase[]>(
      `${this.apiUrl}/my-purchases`,
      {
        withCredentials: true
      }
    );
  }

  getAssignableUsers(): Observable<AssignmentUser[]> {
    return this.http.get<AssignmentUser[]>(
      `${this.apiUrl}/users`,
      {
        withCredentials: true
      }
    );

  }

  assignPurchases(
    purchaseIds: number[],
    targetUserId: number
  ): Observable<AssignedPurchase[]> {
    return this.http.post<AssignedPurchase[]>(
      `${this.apiUrl}/assign`,
      { purchaseIds, targetUserId },
      {
        withCredentials: true
      }
    );
  }

  unassignPurchases(purchaseIds: number[]): Observable<AssignedPurchase[]> {
    return this.http.post<AssignedPurchase[]>(
      `${this.apiUrl}/unassign`,
      { purchaseIds },
      {
        withCredentials: true
      }
    );
  }
  unassignAllPurchases(): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/unassign-all`,
      {},
      { withCredentials: true }
    );
  }
  completePurchase(purchaseId: number): Observable<unknown> {
    return this.http.post<unknown>(
      `${this.apiUrl}/${purchaseId}/complete`,
      {},
      { withCredentials: true }
    );
  }

}