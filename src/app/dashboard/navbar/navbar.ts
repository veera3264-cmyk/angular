import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { IdleTimeoutService } from '../../../services/idle-timeout.service';
import { switchMap } from 'rxjs';
import { AssignmentService } from '../../../services/assignement.service';
import { LoaderService } from '../../../services/loader.service';



@Component({
  selector: 'app-navbar',
  imports: [MatIconModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {

  readonly EmailId = signal('');


  readonly isMenuOpen = signal(false);



  constructor(private authService: AuthService,
    private idleService: IdleTimeoutService,
    private router: Router,
    private assignmentService: AssignmentService,
    private loaderService: LoaderService
  ) { }

  ngOnInit(): void {

    this.authService.getCurrentUser()
      .subscribe({
        next: (response) => {
  
          this.EmailId.set(response.email);

         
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
    this.loaderService.show();
     this.idleService.stopWatching();
    this.loaderService.hide();
   
    


    // this.authService.logout().subscribe({
    //   next: () => {
    //     this.idleService.stopWatching();
    //     void this.router.navigate(['/']);
    //   },
    //   error: (error: unknown) => {
    //     console.error('Logout failed', error);
    //   },
    // });
    ;

    this.assignmentService
      .unassignAllPurchases()
      .pipe(
        switchMap(() => this.authService.logout())
      )
      .subscribe({
        next: () => {
          sessionStorage.removeItem('triggerAutoAssignment');
          void this.router.navigate(['/'], {
            queryParams: { reason: 'inactivity' },
          });
        },
        error: (error) => {
          console.error('Auto logout failed', error);
          this.idleService.startWatching();
        },
      });


  }

  toggleMenu(): void {
    this.isMenuOpen.update(isOpen => !isOpen);
  }
}

