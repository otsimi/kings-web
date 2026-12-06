export type PredictionStatus =
  'won' | 'lost' | 'pending';

export function getPredictionStatus(
  outcome: string | null | undefined
): PredictionStatus {

  const value = (outcome ?? '')
    .trim()
    .toLowerCase();

  switch (value) {
    case 'true':
      return 'won';

    case 'false':
      return 'lost';

    default:
      return 'pending';
  }
}

export function getPredictionStatusClass(
  outcome: string | null | undefined
): string {

  return `tip-${getPredictionStatus(outcome)}`;
}

export function getPredictionStatusLabel(
  outcome: string | null | undefined
): string {

  const status = getPredictionStatus(outcome);

  switch (status) {
    case 'won':
      return 'Won';

    case 'lost':
      return 'Lost';

    default:
      return 'Pending';
  }
}