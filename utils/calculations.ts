
import { DurationType, MealOption } from '../types';

/**
 * Logic: 
 * - Deductions are based on percentages of the LONG (24h++) rate.
 * - Breakfast: 20%, Lunch: 40%, Dinner: 40%
 * - Base amount is either the Short or Long rate.
 */
export const calculateDailyAmount = (
  baseRate: number, // shortRate or longRate
  fullRate: number, // always longRate
  mealOption: MealOption
): number => {
  const bDeduct = fullRate * 0.20;
  const lDeduct = fullRate * 0.40;
  const dDeduct = fullRate * 0.40;

  let deduction = 0;
  switch (mealOption) {
    case 'none': deduction = 0; break;
    case 'breakfast': deduction = bDeduct; break;
    case 'lunch': deduction = lDeduct; break;
    case 'dinner': deduction = dDeduct; break;
    case 'breakfast_lunch': deduction = bDeduct + lDeduct; break;
    case 'breakfast_dinner': deduction = bDeduct + dDeduct; break;
    case 'lunch_dinner': deduction = lDeduct + dDeduct; break;
    case 'all': deduction = bDeduct + lDeduct + dDeduct; break;
  }

  const result = baseRate - deduction;
  return Math.max(0, result);
};

export const formatCurrency = (val: number, currency: string = '€') => {
  // Matches PDF style: 27,20 €
  const formatted = val.toLocaleString('de-DE', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
  return `${formatted} ${currency}`;
};

export const formatDatePDF = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
};
