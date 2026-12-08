import {
  Component,
  inject,
  signal,
  OnInit
} from '@angular/core';

import {
  Router,
  RouterLink
} from '@angular/router';

import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';

import {
  LucideAngularModule,
  Crown,
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle
} from 'lucide-angular';

import { AuthService } from
  '../../../core/services/auth.service';


@Component({

  selector: 'app-register',

  standalone: true,

  imports: [
    RouterLink,
    ReactiveFormsModule,
    LucideAngularModule
  ],

  templateUrl: './register.component.html',

  styleUrl: './register.component.scss'

})
export class Register implements OnInit {

  private readonly authService =
    inject(AuthService);

  private readonly router =
    inject(Router);

  private readonly fb =
    inject(FormBuilder);


  readonly Crown = Crown;
  readonly User = User;
  readonly Mail = Mail;
  readonly LockKeyhole = LockKeyhole;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly LoaderCircle = LoaderCircle;
  readonly AlertCircle = AlertCircle;


  readonly loading = this.authService.loading;

  readonly error = this.authService.error;

  readonly showPassword = signal(false);

  readonly passwordMismatch = signal(false);


  readonly registerForm = this.fb.nonNullable.group({

    name: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.pattern(/\S/)
      ]
    ],

    email: [
      '',
      [
        Validators.required,
        Validators.email
      ]
    ],

    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8)
      ]
    ],

    confirmPassword: [
      '',
      Validators.required
    ]

  });


  ngOnInit(): void {

    this.authService.clearError();

  }


  async register(): Promise<void> {

    this.passwordMismatch.set(false);

    if (this.registerForm.invalid) {

      this.registerForm.markAllAsTouched();

      return;

    }

    if (this.loading()) {
      return;
    }

    const {
      name,
      email,
      password,
      confirmPassword
    } = this.registerForm.getRawValue();

    if (password !== confirmPassword) {

      this.passwordMismatch.set(true);

      return;

    }

    try {

      await this.authService.register(
        name,
        email,
        password
      );

      await this.router.navigate(['/account']);

    } catch {

      // AuthService handles the error message.

    }

  }


  togglePassword(): void {

    this.showPassword.update(value => !value);

  }

}
