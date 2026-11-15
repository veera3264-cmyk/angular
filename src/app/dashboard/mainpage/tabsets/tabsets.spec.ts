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
});
