export enum CalculationMethod {
  WEIGHT = 'WEIGHT',
  BSA = 'BSA',
  ADULT_DOSE = 'ADULT_DOSE',
  AGE = 'AGE'
}

export interface CalculationResult {
  dosage: number; // in mg
  details: string;
  formula: string;
  warning?: string;
  bsa?: number; // Body surface area if calculated
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface UserInput {
  medicationName: string; // Name of the medicine
  weight: string; // kg
  height: string; // cm
  age: string; // years
  ageMonths: string; // months (for infants)
  dosePerKg: string; // mg/kg
  dosePerM2: string; // mg/m2
  adultDose: string; // mg
  isInfant: boolean; // For age calculation
}