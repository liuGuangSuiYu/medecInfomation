import { CalculationResult, UserInput } from '../types';

export const calculateByWeight = (input: UserInput): CalculationResult | null => {
  const weight = parseFloat(input.weight);
  const dosePerKg = parseFloat(input.dosePerKg);

  if (isNaN(weight) || isNaN(dosePerKg)) return null;

  return {
    dosage: weight * dosePerKg,
    details: `${weight} kg × ${dosePerKg} mg/kg`,
    formula: 'Total Dose = Weight (kg) × Dose per kg',
  };
};

export const calculateByBSA = (input: UserInput): CalculationResult | null => {
  const weight = parseFloat(input.weight);
  const height = parseFloat(input.height);
  const dosePerM2 = parseFloat(input.dosePerM2);

  if (isNaN(weight) || isNaN(height) || isNaN(dosePerM2)) return null;

  // Mosteller Formula
  const bsa = Math.sqrt((weight * height) / 3600);

  return {
    dosage: bsa * dosePerM2,
    details: `BSA: ${bsa.toFixed(2)} m² × ${dosePerM2} mg/m²`,
    formula: 'BSA = √((Height(cm) × Weight(kg)) / 3600)',
    bsa: bsa
  };
};

export const calculateByAdultDose = (input: UserInput): CalculationResult | null => {
  // Using Clark's Rule: (Weight in kg / 70) * Adult Dose
  // Assumes average adult weight ~70kg (common medical standard for this rule, sometimes 68kg or 75kg depending on region, using 70 as standard).
  const weight = parseFloat(input.weight);
  const adultDose = parseFloat(input.adultDose);

  if (isNaN(weight) || isNaN(adultDose)) return null;

  const fraction = weight / 70;

  return {
    dosage: fraction * adultDose,
    details: `(${weight} kg / 70 kg) × ${adultDose} mg`,
    formula: "Clark's Rule: (Child Weight / 70) × Adult Dose",
    warning: "Note: Based on an average adult weight of 70kg. Consult a doctor for high-risk medications."
  };
};

export const calculateByAge = (input: UserInput): CalculationResult | null => {
  const adultDose = parseFloat(input.adultDose);
  
  if (isNaN(adultDose)) return null;

  if (input.isInfant) {
    // Fried's Rule: (Age in Months / 150) * Adult Dose
    const months = parseFloat(input.ageMonths);
    if (isNaN(months)) return null;
    
    return {
      dosage: (months / 150) * adultDose,
      details: `(${months} months / 150) × ${adultDose} mg`,
      formula: "Fried's Rule (Infants < 1y): (Age(mo) / 150) × Adult Dose",
      warning: "Strictly for infants. Consult a pediatrician immediately for infants under 3 months."
    };
  } else {
    // Young's Rule: (Age / (Age + 12)) * Adult Dose
    const age = parseFloat(input.age);
    if (isNaN(age)) return null;

    return {
      dosage: (age / (age + 12)) * adultDose,
      details: `(${age} / (${age} + 12)) × ${adultDose} mg`,
      formula: "Young's Rule (1-12y): (Age / (Age + 12)) × Adult Dose"
    };
  }
};