import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../services/auth.service';
import { AssignmentService, AssignedPurchase } from '../../../services/assignement.service';
import { PurchaseService } from '../../../services/purchase.service';
import { Purchase } from '../../models/purchase.model';
import { Mainpage } from './mainpage';

describe('Mainpage', () => {
  const provideCurrentUser = (role = 'ROLE_USER') => ({
    provide: AuthService,
    useValue: {
      getCurrentUser: vi.fn(() => of({ email: 'user@example.com', role }))
    }
  });

  it('clears assignment messages after the timeout and restarts the timeout for newer messages', async () => {
    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser(),
        { provide: PurchaseService, useValue: { getPurchases: vi.fn(() => of([])) } },
        { provide: AssignmentService, useValue: { triggerAssignment: vi.fn(() => of([])) } }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    const mainpage = fixture.componentInstance;

    vi.useFakeTimers();
    try {
      mainpage.showMessage('First message');
      vi.advanceTimersByTime(200);
      mainpage.showMessage('Latest message');
      vi.advanceTimersByTime(200);

      expect(mainpage.assignmentMessage()).toBe('Latest message');

      vi.advanceTimersByTime(1800);
      expect(mainpage.assignmentMessage()).toBeNull();
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });

  it('shows assigned deliveries after the automatic assignment request completes', async () => {
    sessionStorage.setItem('triggerAutoAssignment', 'true');
    const assignmentResponse = new Subject<AssignedPurchase[]>();
    const assignedPurchase: Purchase = {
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
    const purchaseService = {
      getPurchases: vi.fn(() => of([assignedPurchase]))
    };
    const assignmentService = {
      triggerAssignment: vi.fn(() => assignmentResponse.asObservable()),
      getMyAssignments: vi.fn(() => of([]))
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser(),
        { provide: PurchaseService, useValue: purchaseService },
        { provide: AssignmentService, useValue: assignmentService }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;

    expect(assignmentService.triggerAssignment).toHaveBeenCalledOnce();
    expect(purchaseService.getPurchases).not.toHaveBeenCalled();
    expect(mainpage.selectedStatus()).toBe('deliveries');

    assignmentResponse.next([{ id: assignedPurchase.id }]);
    assignmentResponse.complete();

    expect(purchaseService.getPurchases).toHaveBeenCalledOnce();
    expect(assignmentService.getMyAssignments).not.toHaveBeenCalled();
    expect(mainpage.assignedPurchaseIds()).toEqual(new Set([assignedPurchase.id]));
    expect(mainpage.filteredPurchases().map(purchase => purchase.id)).toEqual([42]);

    mainpage.onClearAllFilters();
    expect(mainpage.selectedStatus()).toBe('all');
  });

  it('loads assignable users for admins on page load and displays failures', async () => {
    sessionStorage.setItem('triggerAutoAssignment', 'true');
    const assignmentService = {
      triggerAssignment: vi.fn(() => of([])),
      getMyAssignments: vi.fn(() => of([])),
      getAssignableUsers: vi.fn(() => {
        return throwError(() => ({
          error: { message: 'Administrator access is required.' }
        }));
      })
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser('admin'),
        { provide: PurchaseService, useValue: { getPurchases: vi.fn(() => of([])) } },
        { provide: AssignmentService, useValue: assignmentService }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;
    mainpage.onAssignmentUsersRequested();

    expect(assignmentService.triggerAssignment).toHaveBeenCalledOnce();
    expect(assignmentService.getAssignableUsers).toHaveBeenCalledOnce();
    expect(mainpage.assignmentError()).toBe('Administrator access is required.');
    expect(mainpage.isLoadingAssignableUsers()).toBe(false);

    fixture.destroy();
  });

  it('shows assigned purchases only in the deliveries tab for regular users', async () => {
    const assignedPurchase: Purchase = {
      id: 42,
      locationId: 1,
      organization: 'Example',
      purchaseDate: '2026-01-01',
      purchaseAmount: null,
      invoiceDate: null,
      invoiceAmount: null,
      vendor: 'Assigned Vendor',
      payment: 'Card',
      invoice: null,
      comments: null,
      createdOn: null,
      aging: null,
      possibleDuplicate: null,
      status: 'deliveries'
    };
    const assignedPendingPurchase: Purchase = {
      ...assignedPurchase,
      id: 44,
      status: 'pending'
    };
    const unassignedPurchase: Purchase = {
      ...assignedPurchase,
      id: 43,
      vendor: 'Unassigned Vendor',
      status: 'pending'
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser('ROLE_USER'),
        { provide: PurchaseService, useValue: { getPurchases: vi.fn(() => of([assignedPurchase, assignedPendingPurchase, unassignedPurchase])) } },
        {
          provide: AssignmentService,
          useValue: {
            getMyAssignments: vi.fn(() => of([
              { id: assignedPurchase.id },
              { id: assignedPendingPurchase.id }
            ])),
            triggerAssignment: vi.fn(() => of([]))
          }
        }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;

    expect(mainpage.currentUserRole()).toBe('user');
    expect(mainpage.selectedStatus()).toBe('deliveries');
    expect(mainpage.filteredPurchases().map(purchase => purchase.id)).toEqual([42]);

    mainpage.onStatusChanged('all');
    expect(mainpage.filteredPurchases().map(purchase => purchase.id)).toEqual([43]);

    mainpage.onStatusChanged('pending');
    expect(mainpage.filteredPurchases().map(purchase => purchase.id)).toEqual([43]);

    fixture.destroy();
  });

  it('shows all purchases for admins, including unassigned purchases', async () => {
    const assignedPurchase: Purchase = {
      id: 42,
      locationId: 1,
      organization: 'Example',
      purchaseDate: '2026-01-01',
      purchaseAmount: null,
      invoiceDate: null,
      invoiceAmount: null,
      vendor: 'Assigned Vendor',
      payment: 'Card',
      invoice: null,
      comments: null,
      createdOn: null,
      aging: null,
      possibleDuplicate: null,
      status: 'pending'
    };
    const unassignedPurchase: Purchase = {
      ...assignedPurchase,
      id: 43,
      vendor: 'Unassigned Vendor'
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser('admin'),
        { provide: PurchaseService, useValue: { getPurchases: vi.fn(() => of([assignedPurchase, unassignedPurchase])) } },
        {
          provide: AssignmentService,
          useValue: {
            getAssignableUsers: vi.fn(() => of([])),
            getMyAssignments: vi.fn(() => of([])),
            triggerAssignment: vi.fn(() => of([]))
          }
        }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;
    mainpage.onStatusChanged('all');

    expect(mainpage.currentUserRole()).toBe('admin');
    expect(mainpage.filteredPurchases().map(purchase => purchase.id)).toEqual([42, 43]);
    expect(TestBed.inject(AssignmentService).triggerAssignment).not.toHaveBeenCalled();

    fixture.destroy();
  });

  it('assigns a single purchase to the selected user', async () => {
    sessionStorage.removeItem('triggerAutoAssignment');
    const assignmentService = {
      getAssignableUsers: vi.fn(() => of([])),
      getMyAssignments: vi.fn(() => of([])),
      triggerAssignment: vi.fn(() => of([])),
      assignPurchases: vi.fn(() => of([{ id: 42 }]))
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser('admin'),
        { provide: PurchaseService, useValue: { getPurchases: vi.fn(() => of([])) } },
        { provide: AssignmentService, useValue: assignmentService }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;
    mainpage.onAssignSinglePurchase({ purchaseId: 42, targetUserId: 7 });

    expect(assignmentService.assignPurchases).toHaveBeenCalledWith([42], 7);
    expect(mainpage.assignmentMessage()).toBe('Assigned 1 purchase.');
    expect(mainpage.isAssigningPurchases()).toBe(false);

    fixture.destroy();
  });

  it('assigns selected purchases to the chosen user and clears the selection', async () => {
    const assignedPurchase: Purchase = {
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
    const purchaseService = {
      getPurchases: vi.fn(() => of([assignedPurchase]))
    };
    const assignmentService = {
      triggerAssignment: vi.fn(() => of([])),
      getMyAssignments: vi.fn(() => of([{ id: assignedPurchase.id }])),
      getAssignableUsers: vi.fn(() => of([])),
      assignPurchases: vi.fn(() => of([{ id: assignedPurchase.id }]))
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser(),
        { provide: PurchaseService, useValue: purchaseService },
        { provide: AssignmentService, useValue: assignmentService }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;
    mainpage.onSelectedPurchaseIdsChanged([assignedPurchase.id]);
    mainpage.onSelectedPurchaseCountChanged(1);
    mainpage.onAssignPurchases(7);

    expect(assignmentService.assignPurchases).toHaveBeenCalledWith(
      [assignedPurchase.id],
      7
    );
    expect(mainpage.selectedPurchaseCount()).toBe(0);
    expect(mainpage.selectedPurchaseIds()).toEqual([]);
    expect(mainpage.assignmentMessage()).toBe('Assigned 1 purchase.');
    expect(assignmentService.getMyAssignments).toHaveBeenCalledTimes(2);
  });

  it('unassigns selected purchases and clears the selection', async () => {
    const assignedPurchase: Purchase = {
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
    const purchaseService = {
      getPurchases: vi.fn(() => of([assignedPurchase]))
    };
    const assignmentService = {
      triggerAssignment: vi.fn(() => of([{ id: assignedPurchase.id }])),
      getMyAssignments: vi.fn(() => of([])),
      unassignPurchases: vi.fn(() => of([{ id: assignedPurchase.id }]))
    };

    await TestBed.configureTestingModule({
      imports: [Mainpage],
      providers: [
        provideCurrentUser(),
        { provide: PurchaseService, useValue: purchaseService },
        { provide: AssignmentService, useValue: assignmentService }
      ]
    })
      .overrideComponent(Mainpage, { set: { imports: [], template: '' } })
      .compileComponents();

    const fixture = TestBed.createComponent(Mainpage);
    fixture.detectChanges();

    const mainpage = fixture.componentInstance;
    mainpage.onSelectedPurchaseIdsChanged([assignedPurchase.id]);
    mainpage.onSelectedPurchaseCountChanged(1);
    mainpage.onUnassignPurchases();

    expect(assignmentService.unassignPurchases).toHaveBeenCalledWith(
      [assignedPurchase.id]
    );
    expect(mainpage.selectedPurchaseCount()).toBe(0);
    expect(mainpage.selectedPurchaseIds()).toEqual([]);
    expect(mainpage.assignmentMessage()).toBe('Unassigned 1 purchase.');
  });
});
