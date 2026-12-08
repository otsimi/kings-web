import {
  Component,
  inject,
  signal,
  OnInit
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';

import {
  LucideAngularModule,
  KeyRound,
  Mail,
  LoaderCircle,
  AlertCircle,
  CheckCircle
} from 'lucide-angular';

import { AuthService } from
  '../../../core/services/auth.service';


@Component({

  selector: 'app-forgot-password',

  standalone: true,

  imports: [
    RouterLink,
    ReactiveFormsModule,
    LucideAngularModule
  ],

  templateUrl: './forgot-password.component.html',

  styleUrl: './forgot-password.component.scss'

})
export class ForgotPassword implements OnInit {

  private readonly authService =
    inject(AuthService);

  private readonly fb =
    inject(FormBuilder);


  readonly KeyRound = KeyRound;
  readonly Mail = Mail;
  readonly LoaderCircle = LoaderCircle;
  readonly AlertCircle = AlertCircle;
  readonly CheckCircle = CheckCircle;


  readonly loading = this.authService.loading;

  readonly error = this.authService.error;

  readonly success = signal(false);


  readonly resetForm = this.fb.nonNullable.group({

    email: [
      '',
      [
        Validators.required,
        Validators.email
      ]
    ]

  });


  ngOnInit(): void {

    this.authService.clearError();

  }


  async resetPassword(): Promise<void> {

    if (this.resetForm.invalid) {

      this.resetForm.markAllAsTouched();

      return;

    }

    if (this.loading()) {
      return;
    }

    this.success.set(false);

    const { email } =
      this.resetForm.getRawValue();

    try {

      await this.authService.resetPassword(email);

      this.success.set(true);

    } catch (error) {

      const code = (
        error as { code?: string } | null
      )?.code;

      if (code === 'auth/user-not-found') {

        this.authService.clearError();

        this.success.set(true);

      }

    }

  }

}
