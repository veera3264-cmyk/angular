import { Component, inject, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';
import { LoginService } from '../../../services/login.service';
import { MatIconModule } from '@angular/material/icon';
import { IdleTimeoutService } from '../../../services/idle-timeout.service';
import { LoaderService } from '../../../services/loader.service';
import { LoaderComponent } from '../loader/loader.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, MatIconModule, LoaderComponent],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  userName: string = '';
  createPassword: string = '';
  reEnterPassword: string = '';
  EmailID: string = '';
  Password: string = '';

  currentStep: 'login' | 'signup' = 'login';

  

  errorMessage: string = '';
  successMessage: string = '';

  showPassword: boolean = false;
  showCreatePassword: boolean = false;
  showReEnterPassword: boolean = false;

  constructor(
    @Inject(LoginService) private loginService: LoginService,
    private idleService: IdleTimeoutService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private loaderService: LoaderService
  ) { }

  get isLoading(): boolean {
    return this.loaderService.isLoading();
  }



  showSignup() {
    this.loaderService.show();
    this.currentStep = 'signup';

    this.EmailID = '';
    this.Password = '';

    this.errorMessage = '';
    this.successMessage = '';
    this.loaderService.hide();
    
  }

  showLogin() {
    this.loaderService.show();
    this.currentStep = 'login';

    this.userName = '';
    this.EmailID = '';
    this.createPassword = '';
    this.reEnterPassword = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.loaderService.hide();
  }

  onLogin(): void {
    

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.EmailID.trim() || !this.Password.trim()) {

      this.errorMessage =
        'Please enter the Email ID and password.';
      return;
    }

    const loginData = {

      email: this.EmailID.trim(),
      password: this.Password
    };
    this.loaderService.show();
    this.cdr.detectChanges();

    this.loginService.login(loginData)
      .subscribe({

        next: (result: any) => {

          if (result.status === 'SUCCESS') {
            sessionStorage.setItem('triggerAutoAssignment', 'true');
            this.idleService.startWatching();
            this.successMessage = result.message;

            this.loaderService.waitForMinimumDuration()
              .then(() => this.router.navigate(['/dashboard']))
              .then(() => this.loaderService.hide())
              .catch(err => {
                this.loaderService.hide();
                console.error('Navigation Error:', 'Credentials are invalid or server error occurred', err);
              });

          } else {
            this.loaderService.hide();
            this.errorMessage =
              result.message || 'Invalid Credentials';
            this.cdr.detectChanges();
          }

          this.cdr.detectChanges();
        },

        error: (error: any) => {

          console.error(error);
          this.loaderService.hide();
          if (error.status === 401) {
            this.errorMessage = 'Invalid email or password';
          } else if (error.status === 0) {
            this.errorMessage = 'Unable to connect to server';
          } else {
            this.errorMessage = 'Server error occurred';
          }
          this.cdr.detectChanges();
        }
      });

  }
  onLoginKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') {
      return;
    }

    if (this.currentStep === 'login') {
      this.onLogin();
    } else if (this.currentStep === 'signup') {
      this.onSignUP();
    }
  }

  onSignUP(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      this.userName.trim() === '' ||
      this.EmailID.trim() === '' ||
      this.createPassword.trim() === '' ||
      this.reEnterPassword.trim() === ''
    ) {

      this.errorMessage =
        'Please fill all the fields.';
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/
        .test(this.EmailID.trim())
    ) {

      this.errorMessage =
        'Please enter a valid email address.';
      return;
    }

    if (
      this.createPassword !==
      this.reEnterPassword
    ) {

      this.errorMessage =
        'Passwords do not match.';
      return;
    }

    if (this.createPassword.length <= 8) {

      this.errorMessage =
        'Password must contain more than 8 characters.';
      return;
    }

    if (!/[A-Z]/.test(this.createPassword)) {

      this.errorMessage =
        'Password must contain at least one capital letter.';
      return;
    }

    if (!/[0-9]/.test(this.createPassword)) {

      this.errorMessage =
        'Password must contain at least one numeric character.';
      return;
    }

    if (
      !/[!@#$%^&*(),.?":{}|<>_\-]/
        .test(this.createPassword)
    ) {

      this.errorMessage =
        'Password must contain at least one special character.';
      return;
    }

    const signUpData = {

      username: this.userName.trim(),
      email: this.EmailID.trim(),
      password: this.createPassword
    };

    this.loaderService.show();
    this.loginService.signup(signUpData)
      .subscribe({

        next: (result: any) => {

          if (result.status === 'FAILED') {

            this.loaderService.hide();
            this.errorMessage =
              result.message;
            return;
          }

          this.loaderService.hide();
          this.successMessage =
            result.message;

          this.userName = '';
          this.EmailID = '';
          this.createPassword = '';
          this.reEnterPassword = '';

          this.currentStep = 'login';

          this.cdr.detectChanges();
        },

        error: (error: any) => {

          console.error(error);
          this.loaderService.hide();

          this.errorMessage =
            error.error?.message ||
            'Unable to connect to server';
        }
      });
  }

}
