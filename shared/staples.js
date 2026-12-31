/** Everyday foods for the comparison tool. Typical values per 100 g, rounded, based on USDA FoodData Central. */
const row = (name, calories, protein, carbs, fat, fiber, vitC, vitA, potassium, folate) => ({ name, calories, protein, carbs, fat, fiber, vitC, vitA, potassium, folate });
export const staples = [
  row('Almonds', 579, 21.2, 21.6, 49.9, 12.5, 0, 0, 733, 44),
  row('Brown rice, cooked', 112, 2.3, 23.5, 0.8, 1.8, 0, 0, 79, 4),
  row('Chicken breast, cooked', 165, 31, 0, 3.6, 0, 0, 6, 256, 4),
  row('Chickpeas, cooked', 164, 8.9, 27.4, 2.6, 7.6, 1, 1, 291, 172),
  row('Egg, boiled', 155, 12.6, 1.1, 10.6, 0, 0, 149, 126, 44),
  row('Greek yogurt, plain', 97, 9, 4, 5, 0, 0, 27, 141, 5),
  row('Lentils, cooked', 116, 9, 20.1, 0.4, 7.9, 2, 0, 369, 181),
  row('Oats, dry', 379, 13.2, 67.7, 6.5, 10.1, 0, 0, 362, 32),
  row('Salmon, cooked', 206, 22.1, 0, 12.4, 0, 4, 69, 384, 34),
  row('Tofu, firm', 144, 17.3, 2.8, 8.7, 2.3, 0, 0, 237, 29),
  row('White rice, cooked', 130, 2.7, 28.2, 0.3, 0.4, 0, 0, 35, 3),
];
