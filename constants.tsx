
import { CountryRate } from './types';

export const DEFAULT_COUNTRIES: CountryRate[] = [
  { name: 'Vietnam', shortRate: 24.00, longRate: 30.00 },
  { name: 'Germany', shortRate: 14.00, longRate: 28.00 },
  { name: 'France', shortRate: 15.00, longRate: 30.00 },
  { name: 'USA', shortRate: 40.00, longRate: 50.00 },
  { name: 'Custom', shortRate: 0, longRate: 0 },
];

export const MEAL_LABELS: Record<string, string> = {
  none: 'No food provided',
  breakfast: 'Breakfast provided',
  lunch: 'Lunch provided',
  dinner: 'Dinner provided',
  breakfast_lunch: 'Breakfast and Lunch provided',
  breakfast_dinner: 'Breakfast and Dinner provided',
  lunch_dinner: 'Lunch and Dinner provided',
  all: 'All meals provided'
};
