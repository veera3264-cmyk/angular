import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { IdleTimeoutService } from '../../../services/idle-timeout.service';



@Component({
  selector: 'app-navbar',
  imports: [MatIconModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {

  EmailID: string = '';


  readonly isMenuOpen = signal(false);
  

  constructor(private authService: AuthService,
    private idleService: IdleTimeoutService,
    private router: Router
  ) { }

  ngOnInit(): void {

  this.authService.getCurrentUser()
    .subscribe({
      next: (response) => {

        this.EmailID = response.email;

        console.log(
          'Logged In User:',
          this.EmailID
        );
      },
      error: (error) => {

        console.error(
          'Unable to load current user',
          error
        );
      }
    });
}
  onLogout(): void {
  this.authService.logout().subscribe({
    next: () => {
      this.idleService.stopWatching();
      void this.router.navigate(['/']);
    },
    error: (error: unknown) => {
      console.error('Logout failed', error);
    },
  });
  }

  toggleMenu(): void {
    this.isMenuOpen.update(isOpen => !isOpen);
  }
}

