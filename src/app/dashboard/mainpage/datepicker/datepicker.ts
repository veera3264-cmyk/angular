import { ChangeDetectionStrategy, Component, OnInit, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { DateRangeFilter } from '../purchase-filters.model';

function recentDateRange(days: number): DateRangeFilter {
  // Include today in the requested number of calendar days.
  const endDate = new Date();
  endDate.setHours(0, 0, 0, 0);

  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - days + 1);

  return { startDate, endDate };
}

@Component({
  selector: 'app-datepicker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './datepicker.html',
  styleUrl: './datepicker.css'
})
export class Datepicker implements OnInit {
  readonly resetToken = input(0);
  readonly dateRangeSelected = output<DateRangeFilter | null>();
  readonly startDate = signal<Date | null>(null);
  readonly endDate = signal<Date | null>(null);
  readonly selectedPresetDays = signal<number | null>(null);
  readonly quickRanges = [
    { label: 'Today', days: 1 },
    { label: '2 Days', days: 2 },
    { label: '5 Days', days: 5 },
    { label: '7 Days', days: 7 },
    { label: '14 Days', days: 14 },
    { label: '30 Days', days: 30 },
    { label: '90 Days', days: 90 }
  ];

  private lastResetToken = 0;

  constructor() {
    effect(() => {
      const resetToken = this.resetToken();
      if (resetToken === this.lastResetToken) {
        return;
      }

      this.lastResetToken = resetToken;
      this.startDate.set(null);
      this.endDate.set(null);
      // Clearing filters restores the date picker's default seven-day range.
      this.selectQuickRange(7);
    });
   
  }

  ngOnInit(): void {
    this.selectQuickRange(7)
  }

  selectQuickRange(days: number): void {
    const range = recentDateRange(days);
    this.startDate.set(range.startDate);
    this.endDate.set(range.endDate);
    this.selectedPresetDays.set(days);
    this.dateRangeSelected.emit(range);
  }

  onDateChange(): void {
    this.selectedPresetDays.set(null);

    const startDate = this.startDate();
    const endDate = this.endDate();

    if (!startDate || !endDate || startDate > endDate) {
      this.dateRangeSelected.emit(null);
      return;
    }

    this.dateRangeSelected.emit({ startDate, endDate });
  }

}
