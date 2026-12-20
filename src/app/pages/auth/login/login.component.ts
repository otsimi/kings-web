import {
  Component,
  inject,
  signal,
  OnInit
} from '@angular/core';

import {
  Router,
  RouterLink,
  ActivatedRoute
} from '@angular/router';

import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';

import {
  LucideAngularModule,
  Crown,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle
} from 'lucide-angular';

import { AuthService } from
  '../../../core/services/auth.service';


@Component({

  selector: 'app-login',

  standalone: true,

  imports: [
    RouterLink,
    ReactiveFormsModule,
    LucideAngularModule
  ],

  templateUrl: './login.component.html',

  styleUrl: './login.component.scss'

})
export class Login implements OnInit {

  private readonly authService =
    inject(AuthService);

  private readonly router =
    inject(Router);

  private readonly route =
    inject(ActivatedRoute);

  private readonly fb =
    inject(FormBuilder);


  readonly Crown = Crown;
  readonly Mail = Mail;
  readonly LockKeyhole = LockKeyhole;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly ArrowRight = ArrowRight;
  readonly LoaderCircle = LoaderCircle;
  readonly AlertCircle = AlertCircle;


  readonly loading = this.authService.loading;

  readonly authInitialized =
  this.authService.initialized;

  readonly error = this.authService.error;

  readonly showPassword = signal(false);


  readonly loginForm = this.fb.nonNullable.group({

    email: [
      '',
      [
        Validators.required,
        Validators.email
      ]
    ],

    password: [
      '',
      Validators.required
    ]

  });


  ngOnInit(): void {

    this.authService.clearError();

  }


  togglePassword(): void {

    this.showPassword.update(value => !value);

  }


  async login(): Promise<void> {

    if (this.loginForm.invalid) {

      this.loginForm.markAllAsTouched();

      return;

    }

    if (this.loading()) {
      return;
    }

    const { email, password } =
      this.loginForm.getRawValue();

    try {

      await this.authService.login(
        email,
        password
      );

      await this.navigateAfterLogin();

    } catch {

      // AuthService provides the error message.

    }

  }


  async loginWithGoogle(): Promise<void> {

    if (
      !this.authInitialized() ||
      this.loading()
    ) {
      return;
    }
  
    try {
  
      await this.authService.loginWithGoogle();
  
      await this.navigateAfterLogin();
  
    } catch {
  
      // AuthService provides the error message.
  
    }
  
  }


  private async navigateAfterLogin(): Promise<void> {

    const returnUrl =
      this.route.snapshot.queryParamMap.get('returnUrl');
  
    const destination =
      returnUrl &&
      returnUrl.startsWith('/') &&
      !returnUrl.startsWith('//') &&
      !returnUrl.includes('\\')
  
        ? returnUrl
  
        : '/account';
  
    await this.router.navigateByUrl(destination);
  
  }

}