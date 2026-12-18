import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  effect,
  input,
  output,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { PurchaseStatus } from '../../../models/purchaseStatus.model';
import { Purchase } from '../../../models/purchase.model';
import { AssignmentService, AssignmentUser } from '../../../../services/assignement.service';
import { LoaderService } from '../../../../services/loader.service';

interface Complexity {
  value: string;
  viewValue: string;
}

interface Type {
  value: string;
  viewValue: string;
}

@Component({
  selector: 'app-tabsets',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatTabsModule,
    MatDividerModule,
    MatFormFieldModule,
    FormsModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './tabsets.html',
  styleUrl: './tabsets.css'
})



export class Tabsets {
  readonly resetToken = input(0);
  readonly selectedPurchaseCount = input(0);
  readonly assignableUsers = input<AssignmentUser[]>([]);
  readonly currentUserRole = input<string | null>(null);
  readonly isLoadingAssignableUsers = input(false);
  readonly isAssigningPurchases = input(false);
  readonly assignmentError = input<string | null>(null);
  readonly assignmentMessage = input<string | null>(null);
  readonly purchases = signal<Purchase[]>([]);
  readonly possibleDuplicatesChanged = output<boolean>();
  readonly statusChanged = output<PurchaseStatus>();
  readonly assignmentUsersRequested = output<void>();
  readonly assignRequested = output<number>();
  readonly unassignRequested = output<void>();
  readonly completeRequested = output<number>();

  readonly showPossibleDuplicates = signal(false);
  readonly actionModal = signal<'assign' | 'rescan' | null>(null);
  readonly selectedAssignmentUserId = signal<number | 'UNASSIGN' |  null>(null);
  readonly selectedStatus = signal<PurchaseStatus>('deliveries');
  readonly selectedTabIndex = signal(2);

  private lastResetToken = 0;

  title = 'Deliveries';

  readonly complexities: Complexity[] = [
    { value: 'all', viewValue: 'All' },
    { value: 'simple', viewValue: 'Simple' },
    { value: 'medium', viewValue: 'Medium' },
    { value: 'complex', viewValue: 'Complex' }
  ];

  readonly types: Type[] = [
    { value: 'all', viewValue: 'All' },
    { value: 'manufacturers', viewValue: 'Manufacturers' },
    { value: 'others', viewValue: 'Others' },
    { value: 'Thirdpartydistributors', viewValue: 'Third-party Distributors' }
  ];

  readonly purchaseTabs: ReadonlyArray<{
  label: string;
  value: PurchaseStatus;
}> = [
  { label: 'All', value: 'all' },
   { label: 'Pending', value: 'pending' },
  { label: 'Deliveries', value: 'deliveries' },
  { label: 'Invoices', value: 'invoices' },
  { label: 'PartiallyCompleted', value: 'partiallyCompleted' },
  { label: 'Completed', value: 'completed' },
  { label: 'Rescan', value: 'rescan' },
   { label: 'Ineligible', value: 'ineligible' }

];



  

  constructor(
    private assignmentService: AssignmentService,
    private loaderService: LoaderService
  ) {

    
    effect(() => {
      const resetToken = this.resetToken();

      if (resetToken !== this.lastResetToken) {
        this.lastResetToken = resetToken;

        // Reset the toolbar state along with the filters controlled by the parent.
        this.showPossibleDuplicates.set(false);
        this.selectedStatus.set('all');
        this.selectedTabIndex.set(0);
        this.title = 'All';
        this.closeActionModal();
      }
    });

    effect(() => {
      if (this.assignmentMessage()) {
        this.closeActionModal();
      }
    });
  }

  onTabChanged(index: number): void {
    this.loaderService.show();
    const selectedTab = this.purchaseTabs[index];
    if (!selectedTab) {
      return;
    }

    this.selectedTabIndex.set(index);
    this.selectedStatus.set(selectedTab.value);
    this.title = selectedTab.label;

    this.statusChanged.emit(selectedTab.value);
    this.loaderService.hide();
  }

  onPossibleDuplicatesChange(value: boolean): void {
    this.showPossibleDuplicates.set(value);
    this.possibleDuplicatesChanged.emit(value);
  }

  onAssignmentClick(): void {
    this.actionModal.set('assign');
    this.selectedAssignmentUserId.set(null);
    this.assignmentUsersRequested.emit();
  }

  onRescanClick(): void {
    this.actionModal.set('rescan');
  }
  onUserSelectionChanged(value: number | string | null): void {
    this.selectedAssignmentUserId.set(
      value === 'UNASSIGN' || typeof value === 'number' ? value : null
     
    );
  }
 

  closeActionModal(): void {
    this.actionModal.set(null);
    this.selectedAssignmentUserId.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeActionModal();
  }

  onAssignSelected(): void {
    const userId = this.selectedAssignmentUserId();
    if (userId === null || this.isAssigningPurchases()) {
      return;
    }

    if (userId === 'UNASSIGN') {
      this.unassignRequested.emit();
      return;
    }

    this.assignRequested.emit(userId);
  }




 

  onAddPurchase(): void {
    // Add purchase logic
  }
}