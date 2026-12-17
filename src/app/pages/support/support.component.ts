import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';

import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Headset,
  Crown,
  UserCircle,
  Target,
  Mail,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-angular';

import { AppSettingsService } from
  '../../core/services/app-settings.service';

import { SingleTipsAccessService } from
  '../../core/services/single-tips-access.service';


interface SupportFaq {

  readonly id: string;
  readonly question: string;
  readonly answer: string;

}


@Component({
  selector: 'app-support',
  standalone: true,

  imports: [
    RouterLink,
    LucideAngularModule
  ],

  templateUrl: './support.component.html',
  styleUrl: './support.component.scss'
})
export class SupportComponent {

  private readonly appSettingsService =
    inject(AppSettingsService);

  private readonly singleTipsAccessService =
    inject(SingleTipsAccessService);


  // ICONS

  readonly Headset = Headset;
  readonly Crown = Crown;
  readonly UserCircle = UserCircle;
  readonly Target = Target;
  readonly Mail = Mail;
  readonly ChevronDown = ChevronDown;
  readonly ArrowRight = ArrowRight;
  readonly ShieldCheck = ShieldCheck;
  readonly AlertCircle = AlertCircle;


  // CONTACT INFORMATION

  readonly supportEmail = computed(() =>

    this.appSettingsService.supportEmail().trim()

  );

  readonly contactAvailable = computed(() =>

    /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      .test(this.supportEmail())

  );

  readonly emailLink = computed(() => {

    if (!this.contactAvailable()) {
      return null;
    }

    const subject = encodeURIComponent(
      'Kings Predictions - Customer Support'
    );

    return `mailto:${this.supportEmail()}?subject=${subject}`;

  });


  // SUPPORT CATEGORIES

  readonly supportCategories = [

    {
      title: 'VIP & Payments',
      description: 'Purchases and VIP activation.',
      icon: Crown,
      route: '/vip'
    },

    {
      title: 'Account Support',
      description: 'Sign-in and account management.',
      icon: UserCircle,
      route: '/account'
    },

    {
      title: 'Single Tips',
      description: 'Prediction access and rewards.',
      icon: Target,
      route: '/predictions/single'
    },
    


  ];



scrollToContact(): void {

  const contactSection =
    document.getElementById('contact-support');

  contactSection?.scrollIntoView({

    behavior: window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches ? 'auto' : 'smooth',

    block: 'start'

  });

}



  // FREQUENTLY ASKED QUESTIONS

  readonly expandedFaq = signal<string | null>(null);

  readonly faqs = computed<readonly SupportFaq[]>(() => [

    {
      id: 'vip-purchase',

      question: 'How do I purchase VIP access?',

      answer:
        'Open the VIP page, sign in to your account and follow the available checkout instructions when purchases are enabled.'
    },

    {
      id: 'vip-duration',

      question: 'How long does VIP access last?',

      answer:
        'Each successfully activated VIP purchase provides 24 hours of access.'
    },

    {
      id: 'vip-activation',

      question: 'My payment was successful but VIP is locked. What should I do?',

      answer:
        'Ensure you are signed in using the account used during payment. Check your VIP status in My Account. If the issue persists, contact support with your payment reference.'
    },

    {
      id: 'single-tips',

      question: 'How do I unlock Single Tips?',

      answer:
        this.singleTipsAccessService.isTemporaryFreeAccess()

          ? 'Single Tips are temporarily available free of charge during our website launch.'

          : 'Single Tips can be unlocked through rewarded advertisements when available. Rewarded access lasts until midnight East Africa Time.'
    },

    {
      id: 'password',

      question: 'How do I reset my password?',

      answer:
        'Open the sign-in page, select Forgot Password and follow the password reset instructions sent to your registered email address.'
    },

    {
      id: 'predictions',

      question: 'Are predictions guaranteed to win?',

      answer:
        'No. All predictions are provided for informational purposes. Match outcomes are uncertain and no prediction guarantees a win.'
    },

    {
      id: 'results',

      question: 'Where can I find previous predictions?',

      answer:
        'Open the Results page to review historical predictions, match scores and recorded outcomes.'
    },

    {
      id: 'contact',

      question: 'What information should I provide when contacting support?',

      answer:
        'Provide your registered email address, a description of the issue and your transaction reference if applicable. Never share passwords, PINs, OTPs or full card details.'
    }

  ]);


  toggleFaq(id: string): void {

    this.expandedFaq.update(current =>

      current === id ? null : id

    );

  }

}
