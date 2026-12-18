import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ViewChild,
  computed,
  effect,
  input,
  output,
  signal,
  untracked
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';

import { AgingFilter, InvoiceFilter, TableFilters } from '../purchase-filters.model';
import { AssignmentUser } from '../../../../services/assignement.service';
import { Purchase } from '../../../models/purchase.model';
import { PurchaseStatus } from '../../../models/purchaseStatus.model';
import { LoaderService } from '../../../../services/loader.service';

@Component({
  selector: 'app-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatTableModule,
    MatPaginatorModule,
    FormsModule
  ],
  templateUrl: './table.html',
  styleUrl: './table.css'
})
export class Table implements AfterViewInit {
  readonly resetToken = input(0);
  readonly selectionResetToken = input(0);
  readonly status = input<PurchaseStatus>('deliveries');
  readonly purchases = input<Purchase[]>([]);
  readonly allPurchases = input<Purchase[]>([]);
  readonly filtersChanged = output<TableFilters>();
  readonly selectedPurchaseIdsChanged = output<number[]>();
  readonly selectedPurchaseCountChanged = output<number>();
  readonly assignPurchaseRequested = output<{ purchaseId: number; targetUserId: number }>();
  readonly completePurchaseRequested = output<number>();

  readonly assignableUsers = input<AssignmentUser[]>([]);
  readonly isAdmin = input(false);
  readonly isLoadingAssignableUsers = input(false);
  readonly isAssigningPurchases = input(false);
  readonly assignedPurchaseIds = input<ReadonlySet<number>>(new Set<number>());

  readonly selectedPurchaseIds = signal<Set<number>>(new Set());
  readonly allVisiblePurchasesSelected = computed(() => {
    const visiblePurchases = this.purchases();
    const selectedIds = this.selectedPurchaseIds();

    return visiblePurchases.length > 0 &&
      visiblePurchases.every(purchase => selectedIds.has(purchase.id));
  });
  readonly someVisiblePurchasesSelected = computed(() => {
    const visiblePurchases = this.purchases();
    const selectedIds = this.selectedPurchaseIds();
    const selectedCount = visiblePurchases.filter(purchase => selectedIds.has(purchase.id)).length;

    return selectedCount > 0 && selectedCount < visiblePurchases.length;
  });
  readonly displayedColumns = computed(() => {
    let columns = [...this.purchaseColumns];
    if (this.isAdmin()) {
      columns = ['select', ...this.purchaseColumns];
      if (this.status() === 'deliveries' || this.status() === 'all' || this.status() === 'pending' || this.status() === 'ineligible') {
        columns.push('Action');
      }
    }
    if (this.status() !== 'deliveries') {
      columns = columns.filter(col => col !== 'Order');
    }

    return columns;
  });
  readonly filterColumns = computed(() => {
    let columns = [...this.purchaseFilterColumns];
    if (this.isAdmin()) {
      columns = ['filterSelect', ...this.purchaseFilterColumns]
      if (this.status() === 'deliveries' || this.status() === 'all' || this.status() === 'pending' || this.status() === 'ineligible') {
        columns.push('filterAction');
      }
    }
    if (this.status() !== 'deliveries') {
      columns = columns.filter(col => col !== 'filterOrder');
    }
    return columns;
  });

  readonly groups = computed(() => this.uniqueValues(
    this.allPurchases().map(purchase => purchase.organization)
  ));
  readonly payments = computed(() => this.uniqueValues(
    this.allPurchases().map(purchase => purchase.payment)
  ));

  readonly selectedGroup = signal('');
  readonly selectedPayment = signal('');
  readonly selectedVendor = signal('');
  readonly selectedInvoices = signal<InvoiceFilter>(null);
  readonly selectedAging = signal<AgingFilter>(null);

  private readonly purchaseColumns = [

    'Groups',
    'Location',
    'PurchaseDate',
    'PurchaseAmount',
    'InvoiceDate',
    'InvoiceAmount',
    'Vendor',
    'Payment',
    'Invoice',
    'Comments',
    'CreatedOn',
    'Order',
    'UpdatedOn',
    'PossibleDuplicates',
    'Aging',

  ];

  private readonly purchaseFilterColumns = [
    'filterGroups',
    'filterLocation',
    'filterPurchaseDate',
    'filterPurchaseAmount',
    'filterInvoiceDate',
    'filterInvoiceAmount',
    'filterVendor',
    'filterPayment',
    'filterInvoice',
    'filterComments',
    'filterCreatedOn',
    'filterOrder',
    'filterUpdatedOn',
    'filterPossibleDuplicates',
    'filterAging',
  ];

  readonly dataSource = new MatTableDataSource<Purchase>([]);

  @ViewChild(MatPaginator)

  private paginator?: MatPaginator;

  private lastResetToken = 0;

  constructor(private loaderService: LoaderService) {

    effect(() => {
      this.dataSource.data = this.purchases();
      this.paginator?.firstPage();
      
    });


    effect(() => {
      const visibleIds = new Set(this.purchases().map(purchase => purchase.id));
      const selectedIds = this.selectedPurchaseIds();
      const nextSelectedIds = new Set([...selectedIds].filter(id => visibleIds.has(id)));

      // Keep selections scoped to the currently filtered purchases.
      this.updateSelectedPurchaseIds(nextSelectedIds);
    });

    effect(() => {
      this.selectionResetToken();
      // Assignment clears the selection independently of the filter reset control.
      untracked(() => this.updateSelectedPurchaseIds(new Set()));
    });

    effect(() => {
      const resetToken = this.resetToken();
      if (resetToken === this.lastResetToken) {
        return;
      }

      this.lastResetToken = resetToken;
      this.selectedGroup.set('');
      this.selectedPayment.set('');
      this.selectedVendor.set('');
      this.selectedInvoices.set(null);
      this.selectedAging.set(null);
      untracked(() => this.updateSelectedPurchaseIds(new Set()));
    });
  }

  ngAfterViewInit(): void {
    
    if (this.paginator) {
  
      this.dataSource.paginator = this.paginator;
       
    }
   
  }
  
  onPaginatorPageChange(): void {
    this.loaderService.show();
    void this.loaderService.hide();
  }

  onGroupChange(value: string): void {
    this.selectedGroup.set(value);
    this.emitFilters();
  }

  onPaymentChange(value: string): void {
    this.selectedPayment.set(value);
    this.emitFilters();
  }

  onVendorChange(value: string): void {
    this.selectedVendor.set(value);
    this.emitFilters();
  }

  onInvoiceChange(value: string): void {
    this.selectedInvoices.set(value === 'with' || value === 'without' ? value : null);
    this.emitFilters();
  }

  onAgingChange(value: string): void {
    const filter: AgingFilter =
      value === 'under4' || value === '4to8' || value === '8to24' || value === 'over24'
        ? value
        : null;
    this.selectedAging.set(filter);
    this.emitFilters();
  }

  isPurchaseSelected(id: number): boolean {
    return this.selectedPurchaseIds().has(id);
  }

  onPurchaseSelectionChange(id: number, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const selectedIds = new Set(this.selectedPurchaseIds());
    if (event.target.checked) {
      selectedIds.add(id);
    } else {
      selectedIds.delete(id);
    }
    this.updateSelectedPurchaseIds(selectedIds);
  }

  onSelectAllPurchasesChange(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const selectedIds = new Set(this.selectedPurchaseIds());
    for (const purchase of this.purchases()) {
      if (event.target.checked) {
        selectedIds.add(purchase.id);
      } else {
        selectedIds.delete(purchase.id);
      }
    }
    this.updateSelectedPurchaseIds(selectedIds);
  }

  onAssignUserChange(purchaseId: number, event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    const targetUserId = Number(event.target.value);
    event.target.value = '';
    if (!Number.isSafeInteger(targetUserId) || targetUserId <= 0) {
      return;
    }

    this.assignPurchaseRequested.emit({ purchaseId, targetUserId });
  }

  private updateSelectedPurchaseIds(selectedIds: Set<number>): void {
    const currentIds = this.selectedPurchaseIds();
    const unchanged = currentIds.size === selectedIds.size &&
      [...currentIds].every(id => selectedIds.has(id));
    if (unchanged) {
      return;
    }

    this.selectedPurchaseIds.set(selectedIds);
    this.selectedPurchaseIdsChanged.emit([...selectedIds]);
    this.selectedPurchaseCountChanged.emit(selectedIds.size);
  }
  onClickOnOrder(purchaseId: number): void {
    this.completePurchaseRequested.emit(purchaseId);
  }

  private emitFilters(): void {
    this.filtersChanged.emit({
      organization: this.selectedGroup() || null,
      payment: this.selectedPayment() || null,
      invoice: this.selectedInvoices(),
      vendor: this.selectedVendor(),
      aging: this.selectedAging(),
      possibleDuplicatesOnly: false
    });
  }

  private uniqueValues(values: Array<string | null | undefined>): string[] {
    return [...new Set(values.filter((value): value is string => Boolean(value)))].sort();
  }
}
