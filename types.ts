
export type DurationType = 'short' | 'long'; // short: 8-24h, long: 24h++

export type MealOption = 
  | 'none' 
  | 'breakfast' 
  | 'lunch' 
  | 'dinner' 
  | 'breakfast_lunch' 
  | 'breakfast_dinner' 
  | 'lunch_dinner' 
  | 'all';

export interface DailyAllowance {
  date: string;
  durationType: DurationType;
  mealOption: MealOption;
  autoCalculated?: boolean;
}

export interface CountryRate {
  name: string;
  shortRate: number; // 8-24h
  longRate: number;  // 24h++
}

export interface TripData {
  userName: string;
  country: string;
  shortRate: number;
  longRate: number;
  days: DailyAllowance[];
}
