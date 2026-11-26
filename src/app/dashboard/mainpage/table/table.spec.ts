import { TestBed } from '@angular/core/testing';
import { AssignmentUser } from '../../../../services/assignement.service';
import { Purchase } from '../../../models/purchase.model';
import { Table } from './table';

describe('Table selection', () => {
  it('keeps a checked purchase selected and emits its count', async () => {
    const purchase: Purchase = {
      id: 42,
      locationId: 1,
      organization: 'Example',
      purchaseDate: '2026-01-01',
      purchaseAmount: null,
      invoiceDate: null,
      invoiceAmount: null,
      vendor: 'Example Vendor',
      payment: 'Card',
      invoice: null,
      comments: null,
      createdOn: null,
      aging: null,
      possibleDuplicate: null,
      status: 'pending'
    };

    await TestBed.configureTestingModule({
      imports: [Table]
    }).compileComponents();

    const fixture = TestBed.createComponent(Table);
    fixture.componentRef.setInput('purchases', [purchase]);
    fixture.detectChanges();

    const emittedCounts: number[] = [];
    fixture.componentInstance.selectedPurchaseCountChanged.subscribe(
      count => emittedCounts.push(count)
    );

    const checkbox = fixture.nativeElement.querySelector(
      'input[aria-label="Select purchase 42"]'
    ) as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.isPurchaseSelected(purchase.id)).toBe(true);
    expect(emittedCounts).toEqual([1]);
  });
});

describe('Table order action', () => {
  it('shows the Order button only in the Deliveries tab', async () => {
    const purchase: Purchase = {
      id: 42,
      locationId: 1,
      organization: 'Example',
      purchaseDate: '2026-01-01',
      purchaseAmount: null,
      invoiceDate: null,
      invoiceAmount: null,
      vendor: 'Example Vendor',
      payment: 'Card',
      invoice: null,
      comments: null,
      createdOn: null,
      aging: null,
      possibleDuplicate: null,
      status: 'deliveries'
    };

    await TestBed.configureTestingModule({
      imports: [Table]
    }).compileComponents();

    const fixture = TestBed.createComponent(Table);
    fixture.componentRef.setInput('purchases', [purchase]);
    fixture.componentRef.setInput('status', 'deliveries');
    fixture.componentRef.setInput('assignedPurchaseIds', new Set([purchase.id]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.order-button')).toBeTruthy();

    fixture.componentRef.setInput('assignedPurchaseIds', new Set<number>());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.order-button')).toBeNull();

    fixture.componentRef.setInput('assignedPurchaseIds', new Set([purchase.id]));
    fixture.componentRef.setInput('status', 'all');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.order-button')).toBeNull();
  });
});

describe('Table user assignment', () => {
  it('shows an admin-only dropdown and emits the selected user for that row', async () => {
    const purchase: Purchase = {
      id: 42,
      locationId: 1,
      organization: 'Example',
      purchaseDate: '2026-01-01',
      purchaseAmount: null,
      invoiceDate: null,
      invoiceAmount: null,
      vendor: 'Example Vendor',
      payment: 'Card',
      invoice: null,
      comments: null,
      createdOn: null,
      aging: null,
      possibleDuplicate: null,
      status: 'pending'
    };
    const user: AssignmentUser = {
      id: 7,
      username: 'Target User',
      email: 'target@example.com',
      role: 'ROLE_USER'
    };

    await TestBed.configureTestingModule({
      imports: [Table]
    }).compileComponents();

    const fixture = TestBed.createComponent(Table);
    fixture.componentRef.setInput('purchases', [purchase]);
    fixture.componentRef.setInput('isAdmin', true);
    fixture.componentRef.setInput('assignableUsers', [user]);
    fixture.detectChanges();

    const assignmentRequests: Array<{ purchaseId: number; targetUserId: number }> = [];
    fixture.componentInstance.assignPurchaseRequested.subscribe(
      request => assignmentRequests.push(request)
    );

    const dropdown = fixture.nativeElement.querySelector(
      'select[aria-label="Assign purchase 42 to a user"]'
    ) as HTMLSelectElement;
    dropdown.value = String(user.id);
    dropdown.dispatchEvent(new Event('change', { bubbles: true }));

    expect(assignmentRequests).toEqual([{ purchaseId: 42, targetUserId: 7 }]);

    fixture.componentRef.setInput('isAdmin', false);
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('select[aria-label="Assign purchase 42 to a user"]')
    ).toBeNull();
  });
});
