import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Tabsets } from './tabsets';

describe('Tabsets assignment action', () => {
  it('opens the Assign modal when purchases are selected', async () => {
    await TestBed.configureTestingModule({
      imports: [Tabsets]
    }).compileComponents();

    const fixture = TestBed.createComponent(Tabsets);
    fixture.componentRef.setInput('selectedPurchaseCount', 1);
    fixture.detectChanges();

    const usersRequested = vi.fn();
    fixture.componentInstance.assignmentUsersRequested.subscribe(usersRequested);

    fixture.nativeElement.querySelector('.assign-action').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();
    expect(usersRequested).toHaveBeenCalledOnce();
  });

  it('opens the Rescan modal and closes it with Escape', async () => {
    await TestBed.configureTestingModule({
      imports: [Tabsets]
    }).compileComponents();

    const fixture = TestBed.createComponent(Tabsets);
    fixture.componentRef.setInput('selectedPurchaseCount', 1);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.rescan-action').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('emits an unassign request for the unassign selection', async () => {
    await TestBed.configureTestingModule({
      imports: [Tabsets]
    }).compileComponents();

    const fixture = TestBed.createComponent(Tabsets);
    fixture.detectChanges();

    const unassignRequested = vi.fn();
    fixture.componentInstance.unassignRequested.subscribe(unassignRequested);

    fixture.componentInstance.onUserSelectionChanged('UNASSIGN');
    fixture.componentInstance.onAssignSelected();

    expect(unassignRequested).toHaveBeenCalledOnce();
  });

  it('resets the tab state to All when filters are cleared', async () => {
    await TestBed.configureTestingModule({
      imports: [Tabsets]
    }).compileComponents();

    const fixture = TestBed.createComponent(Tabsets);
    fixture.componentRef.setInput('resetToken', 1);
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedStatus()).toBe('all');
    expect(fixture.componentInstance.selectedTabIndex()).toBe(0);
    expect(fixture.componentInstance.title).toBe('All');
  });
});
