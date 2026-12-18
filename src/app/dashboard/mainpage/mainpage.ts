import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize, map } from 'rxjs';
import { DateRangeFilter, EMPTY_SEARCH_CRITERIA_FILTERS, EMPTY_TABLE_FILTERS, SearchCriteriaFilters, TableFilters } from './purchase-filters.model';
import { Purchase } from '../../models/purchase.model';
import { PurchaseStatus } from '../../models/purchaseStatus.model';
import { PurchaseService } from '../../../services/purchase.service';
import { AssignmentService, AssignmentUser } from '../../../services/assignement.service';
import { AuthService } from '../../../services/auth.service';
import { Datepicker } from './datepicker/datepicker';
import { SearchCriteria } from './searchcreteria/searchcreteria';
import { Tabsets } from './tabsets/tabsets';
import { Table } from './table/table';
import { TimerService } from '../../../services/timer.service';
import { LoaderService } from '../../../services/loader.service';



function parsePurchaseDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  // Parse the calendar date locally so ISO timestamps don't shift dates by timezone.
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function isWithinRange(value: string | null, range: DateRangeFilter): boolean {
  const date = parsePurchaseDate(value);
  if (!date) {
    return false;
  }

  const startDate = new Date(range.startDate);
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(range.endDate);
  endDate.setHours(23, 59, 59, 999);

  return date >= startDate && date <= endDate;
}

@Component({
  selector: 'app-mainpage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Datepicker, SearchCriteria, Tabsets, Table],
  templateUrl: './mainpage.html',
  styleUrl: './mainpage.css'
})
export class Mainpage implements OnInit, OnDestroy {
  private readonly purchaseService = inject(PurchaseService);
  private readonly assignmentService = inject(AssignmentService);
  private readonly authService = inject(AuthService);
  private readonly timerService = inject(TimerService);
  private readonly loaderService = inject(LoaderService);

  readonly purchases = signal<Purchase[]>([]);
  readonly assignedPurchaseIds = signal<Set<number>>(new Set());
  readonly currentUserRole = signal<string | null>(null);
  readonly isAdmin = computed(() => normalizeRole(this.currentUserRole()) === 'admin');
  readonly isLoading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly resetToken = signal(0);
  readonly dateRange = signal<DateRangeFilter | null>(null);
  readonly searchFilters = signal<SearchCriteriaFilters>(EMPTY_SEARCH_CRITERIA_FILTERS);
  readonly tableFilters = signal<TableFilters>(EMPTY_TABLE_FILTERS);
  readonly selectedStatus = signal<PurchaseStatus>('deliveries');
  readonly selectedPurchaseCount = signal(0);
  readonly selectedPurchaseIds = signal<number[]>([]);
  readonly assignableUsers = signal<AssignmentUser[]>([]);
  readonly isLoadingAssignableUsers = signal(false);
  readonly isAssigningPurchases = signal(false);
  readonly assignmentError = signal<string | null>(null);
  readonly assignmentMessage = signal<string | null>(null);
  private assignmentMessageTimeout?: ReturnType<typeof setTimeout>;
  readonly remainingTime = toSignal(
    this.timerService.elapsedSeconds$.pipe(
      map(elapsedSeconds => {
        const remainingSeconds = Math.max(0, (9 * 60 * 60) - elapsedSeconds);
        const hours = Math.floor(remainingSeconds / 3600);
        const minutes = Math.floor((remainingSeconds % 3600) / 60);
        const seconds = remainingSeconds % 60;

        return [hours, minutes, seconds]
          .map(value => value.toString().padStart(2, '0'))
          .join(':');
      })
    ),
    { initialValue: '9:00:00' }
  );


  showMessage(message: string): void {
    if (this.assignmentMessageTimeout !== undefined) {
      clearTimeout(this.assignmentMessageTimeout);
    }

    this.assignmentMessage.set(message);
    this.assignmentMessageTimeout = setTimeout(() => {
      this.assignmentMessage.set(null);
      this.assignmentMessageTimeout = undefined;
    }, 2000);
  }

  ngOnDestroy(): void {
    if (this.assignmentMessageTimeout !== undefined) {
      clearTimeout(this.assignmentMessageTimeout);
    }
    this.timerService.stop();
  }

  readonly selectionResetToken = signal(0);

  readonly filteredPurchases = computed(() => {
    const locationFilters = this.searchFilters();
    const tableFilters = this.tableFilters();
    const selectedStatus = this.selectedStatus();
    const dateRanges = [
      this.dateRange(),
      locationFilters.purchaseDateRange
    ].filter((range): range is DateRangeFilter => range !== null);

    // Each selected purchase-date range is an additional constraint.
    return this.purchases().filter(purchase => {
      if (!this.isAdmin()) {
        const isAssigned = this.assignedPurchaseIds().has(purchase.id);
        if (selectedStatus === 'deliveries' ? !isAssigned : isAssigned) {
          return false;
        }
      }

      if (
        selectedStatus !== 'all' &&
        normalizePurchaseStatus(purchase.status) !== normalizePurchaseStatus(selectedStatus)
      ) {
        return false;
      }

      if (
        locationFilters.locationId !== null &&
        String(purchase.locationId) !== locationFilters.locationId
      ) {
        return false;
      }

      if (dateRanges.some(range => !isWithinRange(purchase.purchaseDate, range))) {
        return false;
      }

      if (
        locationFilters.invoiceDateRange &&
        !isWithinRange(purchase.invoiceDate, locationFilters.invoiceDateRange)
      ) {
        return false;
      }

      if (
        tableFilters.organization &&
        purchase.organization !== tableFilters.organization
      ) {
        return false;
      }

      if (tableFilters.payment && purchase.payment !== tableFilters.payment) {
        return false;
      }

      if (tableFilters.aging) {
        const age = purchase.aging;
        if (age === null) {
          return false;
        }

        const matchesAging = {
          under4: age < 4,
          '4to8': age >= 4 && age < 8,
          '8to24': age >= 8 && age <= 24,
          over24: age > 24
        }[tableFilters.aging];

        if (!matchesAging) {
          return false;
        }
      }

      if (tableFilters.invoice === 'with' && !purchase.invoice?.trim()) {
        return false;
      }

      if (tableFilters.invoice === 'without' && purchase.invoice?.trim()) {
        return false;
      }

      const vendorFilter = tableFilters.vendor.trim().toLowerCase();
      if (vendorFilter && !purchase.vendor.toLowerCase().includes(vendorFilter)) {
        return false;
      }

      if (
        tableFilters.possibleDuplicatesOnly &&
        !['y', 'yes', 'true', '1'].includes(
          purchase.possibleDuplicate?.trim().toLowerCase() ?? ''
        )
      ) {
        return false;
      }

      return true;
    });
  });

  ngOnInit(): void {
    const shouldTriggerAssignment =
      sessionStorage.getItem('triggerAutoAssignment') === 'true';

    sessionStorage.removeItem('triggerAutoAssignment');
    this.timerService.start();

    this.authService.getCurrentUser().subscribe({
      next: user => {
        const role = normalizeRole(user.role);
        if (!role) {
          this.loadError.set('Your user role could not be determined.');
          this.isLoading.set(false);
          return;
        }

        this.currentUserRole.set(role);
       
        if (role === 'admin') {
          this.loadAssignableUsers();
        }

        if (shouldTriggerAssignment) {
          this.assignmentService.triggerAssignment().subscribe({
            next: assignments => {
              this.assignedPurchaseIds.set(
                new Set(assignments.map(assignment => assignment.id))
              );
              this.loadPurchases('all');
            },
            error: error => {
              console.error('Could not trigger purchase assignment.', error);
              this.loadMyAssignments();
              this.loadPurchases('all');
            }
          });
        } else {
          this.loadMyAssignments();
          this.loadPurchases('deliveries');
        }
      },
      error: error => {
        console.error('Could not determine the current user role.', error);
        this.loadError.set('Your user role could not be loaded. Please try again later.');
        this.isLoading.set(false);
      }
    });
  }

  private loadAssignableUsers(): void {
    this.isLoadingAssignableUsers.set(true);
    this.assignmentService.getAssignableUsers().subscribe({
      next: users => {
        this.assignableUsers.set(users);
        this.isLoadingAssignableUsers.set(false);
      },
      error: error => {
        console.error('Could not load users for purchase assignment.', error);
        this.assignmentError.set(
          error.error?.message ?? 'Users could not be loaded. Administrator access is required.'
        );
        this.isLoadingAssignableUsers.set(false);
      }
    });
  }

  private loadPurchases(status: PurchaseStatus): void {
    this.purchaseService.getPurchases(status).subscribe({
      next: purchases => {
        this.purchases.set(purchases);
        this.isLoading.set(false);
      },
      error: error => {
        console.error('Could not load purchases for the dashboard.', error);
        this.loadError.set('Purchases could not be loaded. Please try again later.');
        this.isLoading.set(false);
      }
    });
  }

  private loadMyAssignments(): void {
    this.assignmentService.getMyAssignments().subscribe({
      next: assignments => {
        this.assignedPurchaseIds.set(
          new Set(assignments.map(assignment => assignment.id))
        );
      },
      error: error => {
        console.error('Could not load assigned purchases.', error);
      }
    });
  }

  onAssignmentUsersRequested(): void {
    this.assignmentMessage.set(null);
  }

  onAssignPurchases(targetUserId: number): void {
    const purchaseIds = this.selectedPurchaseIds();
    if (purchaseIds.length === 0 || this.isAssigningPurchases()) {
      return;
    }

    this.assignmentError.set(null);
    this.assignmentMessage.set(null);
    this.isAssigningPurchases.set(true);

    this.assignmentService.assignPurchases(purchaseIds, targetUserId).subscribe({
      next: assignments => {
        this.showMessage(
          `Assigned ${assignments.length} purchase${assignments.length === 1 ? '' : 's'}.`
        );
        this.selectedPurchaseIds.set([]);
        this.selectedPurchaseCount.set(0);
        // Notify the table to clear its local checkbox state after a successful assignment.
        this.selectionResetToken.update(token => token + 1);
        this.isAssigningPurchases.set(false);
        this.loadMyAssignments();
      },
      error: error => {
        console.error('Could not assign selected purchases.', error);
        this.assignmentError.set(
          error.error?.message ?? 'Selected purchases could not be assigned.'
        );
        this.isAssigningPurchases.set(false);
      }
    });
  }

  onAssignSinglePurchase(request: { purchaseId: number; targetUserId: number }): void {
    if (!this.isAdmin() || this.isAssigningPurchases()) {
      return;
    }

    this.assignmentError.set(null);
    this.assignmentMessage.set(null);
    this.isAssigningPurchases.set(true);

    this.assignmentService.assignPurchases(
      [request.purchaseId],
      request.targetUserId
    ).subscribe({
      next: () => {
        this.showMessage('Assigned 1 purchase.');
        this.isAssigningPurchases.set(false);
      },
      error: error => {
        console.error('Could not assign purchase to the selected user.', error);
        this.assignmentError.set(
          error.error?.message ?? 'Purchase could not be assigned to the selected user.'
        );
        this.isAssigningPurchases.set(false);
      }
    });
  }

  onUnassignPurchases(): void {
    const purchaseIds = this.selectedPurchaseIds();
    if (purchaseIds.length === 0 || this.isAssigningPurchases()) {
      return;
    }

    this.assignmentError.set(null);
    this.assignmentMessage.set(null);
    this.isAssigningPurchases.set(true);

    this.assignmentService.unassignPurchases(purchaseIds).subscribe({
      next: assignments => {
        this.showMessage(
          `Unassigned ${assignments.length} purchase${assignments.length === 1 ? '' : 's'}.`
        );
        this.selectedPurchaseIds.set([]);
        this.selectedPurchaseCount.set(0);
        this.selectionResetToken.update(token => token + 1);
        this.isAssigningPurchases.set(false);
        this.loadMyAssignments();
      },
      error: error => {
        console.error('Could not unassign selected purchases.', error);
        this.assignmentError.set(
          error.error?.message ?? 'Selected purchases could not be unassigned.'
        );
        this.isAssigningPurchases.set(false);
      }
    });
  }

  onCompletePurchase(purchaseId: number): void {
    this.loaderService.show();
    this.assignmentService.completePurchase(purchaseId)
      .pipe(finalize(() => this.loaderService.hide()))
      .subscribe({
        next: () => {
          this.selectedPurchaseIds.set([]);
          this.selectedPurchaseCount.set(0);
          this.selectionResetToken.update(token => token + 1);
          this.showMessage('Completed 1 purchase.');
          this.loadMyAssignments();
          this.loadPurchases(this.selectedStatus());
        },
        error: error => {
          console.error('Could not complete purchase.', error);

          this.assignmentError.set(
            error.error?.message ??
            'Purchase could not be completed.'
          );
        }
      });
  }

  onDateSelected(range: DateRangeFilter | null): void {
    this.dateRange.set(range);
    if (!range) {
      return;
    }
  }

  onSearchFiltersChanged(filters: SearchCriteriaFilters): void {
    this.searchFilters.set(filters);
  }

  onTableFiltersChanged(filters: TableFilters): void {
    this.tableFilters.update(current => ({
      ...current,
      ...filters,
      possibleDuplicatesOnly: current.possibleDuplicatesOnly
    }));
  }

  onPossibleDuplicatesChanged(showOnly: boolean): void {
    this.tableFilters.update(current => ({
      ...current,
      possibleDuplicatesOnly: showOnly
    }));
  }

  onStatusChanged(status: PurchaseStatus): void {
    this.selectedStatus.set(status);
    this.loadPurchases(status);
  }

  onSelectedPurchaseCountChanged(count: number): void {
    this.selectedPurchaseCount.set(count);
  }

  onSelectedPurchaseIdsChanged(ids: number[]): void {
    this.selectedPurchaseIds.set(ids);
  }

  onClearAllFilters(): void {
    this.dateRange.set(null);
    this.searchFilters.set(EMPTY_SEARCH_CRITERIA_FILTERS);
    this.tableFilters.set(EMPTY_TABLE_FILTERS);
    this.selectedStatus.set('all');
    this.selectedPurchaseCount.set(0);
    this.resetToken.update(token => token + 1);
  }
}

function normalizePurchaseStatus(status: string | null | undefined): string {
  return (status ?? '').replace(/[\s_-]/g, '').toLowerCase();
}

function normalizeRole(role: string | null | undefined): string {
  return (role ?? '').trim().replace(/^ROLE_/i, '').toLowerCase();
}
