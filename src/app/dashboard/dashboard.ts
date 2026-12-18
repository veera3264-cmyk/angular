import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Navbar } from './navbar/navbar';
import { RouterOutlet } from '@angular/router';
import { Mainpage } from './mainpage/mainpage';
import { Footer } from './mainpage/footer/footer';
import { IdleTimeoutService } from '../../services/idle-timeout.service';
import { LoaderComponent } from './loader/loader.component';


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [Navbar, RouterOutlet, Mainpage, Footer, LoaderComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})

export class Dashboard implements OnInit, OnDestroy {
  readonly isLoading: boolean = false;
  private readonly idleService = inject(IdleTimeoutService);

  ngOnInit(): void {
    this.idleService.startWatching();
  }

  ngOnDestroy(): void {
    this.idleService.stopWatching();
  }
}



