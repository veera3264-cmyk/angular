import { TestBed } from '@angular/core/testing';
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
