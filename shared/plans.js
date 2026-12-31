/**
 * What each plan unlocks. The server enforces this, and the pages use it to explain it.
 * Limits and Razorpay ids live in the database once accounts are set up; these are the starting values.
 */
export const DEFAULT_PLANS = [
  { id: 'free', name: 'Free', rank: 0, price: 0, generations: 4, period: 'day', onSale: true },
  { id: 'plus', name: 'Funpies Plus', rank: 1, price: 14900, generations: 50, period: 'month', onSale: true },
  { id: 'pro', name: 'Funpies Pro', rank: 2, price: 29900, generations: 150, period: 'month', onSale: true },
];
export const rankOf = (plan) => ({ free: 0, plus: 1, pro: 2 })[plan] ?? 0;

export const PLAN_COPY = {
  free: { line: 'A fresh start, every single day.', features: ['Complete recipes with nutrition', 'Diet, time and allergy options', 'One-day AI meal plans', 'Chat with Buzo'] },
  plus: { line: 'For kitchens that cook all week.', features: ['Everything in Free', 'Premium recipe collections', 'Set spice level and cuisine style', 'Recipes to suit your equipment'] },
  pro: { line: 'Your own chef, planning ahead.', features: ['Everything in Plus', 'Weekly AI meal plans with shopping lists', 'Protein targets and budget per serving', 'Batch cooking and leftover plans'] },
};

/** Personalisation options that need a plan. Diet, allergies, time and servings are free for everyone. */
export const PERSONAL = {
  spice: { plan: 'plus', label: 'Spice level', choices: ['Mild', 'Medium', 'Hot', 'Very hot'] },
  style: { plan: 'plus', label: 'Cuisine style', choices: ['Indian', 'South Indian', 'Italian', 'Mexican', 'Chinese', 'Thai', 'Middle Eastern', 'Japanese', 'Mediterranean'] },
  equipment: { plan: 'plus', label: 'Equipment', choices: ['One pan', 'Pressure cooker', 'Air fryer', 'Oven', 'Microwave only', 'No cooking'] },
  protein: { plan: 'pro', label: 'Protein per serving', choices: ['At least 20 g', 'At least 30 g', 'At least 40 g'] },
  budget: { plan: 'pro', label: 'Budget per serving', choices: ['Under ₹50', 'Under ₹100', 'Under ₹200'] },
  batch: { plan: 'pro', label: 'Cook ahead', choices: ['Batch cook for 3 days', 'Freezer friendly', 'Plan the leftovers'] },
};
export const FOCUS = ['Everyday healthy', 'High fibre', 'High protein', 'Lower salt', 'Light and fresh', 'Heart friendly'];
