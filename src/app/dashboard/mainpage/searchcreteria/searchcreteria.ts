import { ChangeDetectionStrategy, Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideNativeDateAdapter } from '@angular/material/core';

import { LocationService } from '../../../../services/location.service';
import {LoaderService} from '../../../../services/loader.service';
import {
  DateRangeFilter,
  SearchCriteriaFilters
} from '../purchase-filters.model';
import { Location } from '../../../models/location.model';

@Component({
  selector: 'app-search-criteria',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatAutocompleteModule,
    MatInputModule,
    MatFormFieldModule,
    MatDatepickerModule
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './searchcreteria.html',
  styleUrl: './searchcreteria.css'
})
export class SearchCriteria implements OnInit {
  private readonly locationService = inject(LocationService);

  readonly filtersChanged = output<SearchCriteriaFilters>();
  readonly clearAllRequested = output<void>();
  readonly locations = signal<Location[]>([]);
  readonly locationSearch = signal('');
  readonly locationError = signal<string | null>(null);
  readonly selectedLocation = signal<string | null>(null);
  readonly filteredLocations = computed(() => {
    const query = this.locationSearch().trim().toLowerCase();
    if (!query) {
      return this.locations();
    }

    return this.locations().filter(location =>
      `${location.locationId} ${location.locationName}`.toLowerCase().includes(query)
    );
  });
  readonly displayLocation = (location: Location | null): string =>
    location ? `${location.locationId} - ${location.locationName}` : '';
  readonly purchaseStartDate = signal<Date | null>(null);
  readonly purchaseEndDate = signal<Date | null>(null);
  readonly invoiceStartDate = signal<Date | null>(null);
  readonly invoiceEndDate = signal<Date | null>(null);
  constructor(private loaderService: LoaderService) {}

  ngOnInit(): void {
    this.locationService.getLocation().subscribe({
      next: locations => this.locations.set(locations),
      error: error => {
        console.error('Could not load locations for search criteria.', error);
        this.locationError.set('Locations could not be loaded.');
      }
    });
  }

  emitFilters(): void {
    this.filtersChanged.emit({
      locationId: this.selectedLocation(),
      purchaseDateRange: this.toDateRange(
        this.purchaseStartDate(),
        this.purchaseEndDate()
      ),
      invoiceDateRange: this.toDateRange(
        this.invoiceStartDate(),
        this.invoiceEndDate()
      )
    });
  }

  onClear(): void {
    this.loaderService.show();
    this.selectedLocation.set(null);
    this.locationSearch.set('');
    this.purchaseStartDate.set(null);
    this.purchaseEndDate.set(null);
    this.invoiceStartDate.set(null);
    this.invoiceEndDate.set(null);
    this.clearAllRequested.emit();
    this.loaderService.hide();
  }

  clearLocation(event: MouseEvent): void {
    event.stopPropagation();
    this.selectedLocation.set(null);
    this.locationSearch.set('');
    this.emitFilters();
  }

  onLocationSearchChange(query: string): void {
    this.locationSearch.set(query);
    this.selectedLocation.set(null);
    this.emitFilters();
  }

  onLocationSelected(location: Location): void {
    this.selectedLocation.set(location.locationId.toString());
    this.locationSearch.set(this.displayLocation(location));
    this.emitFilters();
  }

  private toDateRange(
    startDate: Date | null,
    endDate: Date | null
  ): DateRangeFilter | null {
    // Ignore partial or reversed ranges until the user selects a valid pair.
    if (!startDate || !endDate || startDate > endDate) {
      return null;
    }

    return { startDate, endDate };
  }
}
