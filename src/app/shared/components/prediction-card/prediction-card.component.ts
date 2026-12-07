import {
  Component,
  input,
  computed
} from '@angular/core';

import {
  Prediction
} from '../../../core/services/models/prediction.model';

import {
  getPredictionStatusClass,
  getPredictionStatusLabel
} from '../../../core/services/utils/prediction-status';

@Component({
  selector: 'app-prediction-card',
  standalone: true,
  templateUrl: './prediction-card.component.html',
  styleUrl: './prediction-card.component.scss'
})
export class PredictionCard {

  readonly prediction =
    input.required<Prediction>();

  readonly showDate = input(false);

  readonly statusClass = computed(() =>

    getPredictionStatusClass(
      this.prediction().outCome
    )

  );

  readonly statusLabel = computed(() =>

    getPredictionStatusLabel(
      this.prediction().outCome
    )

  );

}