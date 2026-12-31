/** Typical raw values per 100 g, rounded, based on USDA FoodData Central. Vitamin C in mg, vitamin A in µg RAE, potassium in mg. */
const row = (type, name, colour, season, [calories, protein, carbs, fat, fiber, sugar], [vitC, vitA, potassium, folate], pick, use) =>
  ({ type, name, colour, season, calories, protein, carbs, fat, fiber, sugar, vitC, vitA, potassium, folate, pick, use });

export const produce = [
  row('Fruit', 'Mango', '#ffd98a', 'Summer', [60, 0.8, 15, 0.4, 1.6, 13.7], [36, 54, 168, 43], 'Ripe mangoes smell sweet at the stem and give slightly when pressed. Colour is not a reliable guide.', 'Lassi, salsa, sticky rice and salads'),
  row('Fruit', 'Banana', '#fff0a8', 'All year', [89, 1.1, 22.8, 0.3, 2.6, 12.2], [9, 3, 358, 20], 'Buy slightly green to ripen at home. Freeze brown ones, peeled, for baking.', 'Smoothies, pancakes, banana bread'),
  row('Fruit', 'Avocado', '#d6eeb0', 'All year', [160, 2, 8.5, 14.7, 6.7, 0.7], [10, 7, 485, 81], 'Look for gentle give near the stem. Ripen on the counter, then refrigerate.', 'Toast, guacamole, salads and dressings'),
  row('Fruit', 'Strawberry', '#ffc9cf', 'Late spring', [32, 0.7, 7.7, 0.3, 2, 4.9], [59, 1, 153, 24], 'Choose fully red berries with fresh green tops. Wash just before eating.', 'Desserts, smoothies, jam and salads'),
  row('Fruit', 'Blueberry', '#cfd9ff', 'Summer', [57, 0.7, 14.5, 0.3, 2.4, 10], [10, 3, 77, 6], 'A dusty bloom is a sign of freshness. Avoid damp boxes.', 'Porridge, muffins, pancakes'),
  row('Fruit', 'Orange', '#ffd2a0', 'Winter', [47, 0.9, 11.8, 0.1, 2.4, 9.4], [53, 11, 181, 30], 'Heavy fruit is juicy fruit. Keeps for two weeks in the fridge.', 'Juice, salads, marinades and zest'),
  row('Fruit', 'Apple', '#ffd0c4', 'Autumn', [52, 0.3, 13.8, 0.2, 2.4, 10.4], [5, 3, 107, 3], 'Pick firm fruit without soft spots. Keep apart from leafy greens, which they ripen.', 'Snacks, crumbles, slaws and sauces'),
  row('Fruit', 'Pineapple', '#fff0a8', 'Spring', [50, 0.5, 13.1, 0.1, 1.4, 9.9], [48, 3, 109, 18], 'A sweet scent at the base means it is ready. Leaves should look green.', 'Grilled skewers, curries and salsa'),
  row('Fruit', 'Watermelon', '#ffcdd0', 'Summer', [30, 0.6, 7.6, 0.2, 0.4, 6.2], [8, 28, 112, 3], 'Look for a creamy yellow patch and a hollow sound when tapped.', 'Salads with feta, juice and ice lollies'),
  row('Fruit', 'Kiwi', '#d6eeb0', 'Winter', [61, 1.1, 14.7, 0.5, 3, 9], [93, 4, 312, 25], 'Ripe when it gives to light pressure. Ripen beside a banana.', 'Fruit salads, yogurt and marinades'),
  row('Fruit', 'Pomegranate', '#ffc6c0', 'Autumn', [83, 1.7, 18.7, 1.2, 4, 13.7], [10, 0, 236, 38], 'Heavy fruit with taut, angular skin is full of juice.', 'Raita, grain salads and glazes'),
  row('Fruit', 'Papaya', '#ffd2a0', 'All year', [43, 0.5, 10.8, 0.3, 1.7, 7.8], [61, 47, 182, 37], 'Mostly yellow skin that yields slightly is ripe.', 'Breakfast bowls, salads and smoothies'),
  row('Vegetable', 'Carrot', '#ffd2a0', 'All year', [41, 0.9, 9.6, 0.2, 2.8, 4.7], [6, 835, 320, 19], 'Choose firm roots. Remove the leafy tops before storing.', 'Soups, roasting, slaws and halwa'),
  row('Vegetable', 'Broccoli', '#cdebc0', 'Autumn', [34, 2.8, 6.6, 0.4, 2.6, 1.7], [89, 31, 316, 63], 'Tight, dark green heads are freshest. The stalk is good to eat too.', 'Steaming, stir-fries and pasta'),
  row('Vegetable', 'Spinach', '#cdebc0', 'Spring', [23, 2.9, 3.6, 0.4, 2.2, 0.4], [28, 469, 558, 194], 'Pick crisp leaves and store with a paper towel to absorb moisture.', 'Curries, omelettes, smoothies'),
  row('Vegetable', 'Tomato', '#ffc6c0', 'Summer', [18, 0.9, 3.9, 0.2, 1.2, 2.6], [14, 42, 237, 15], 'Keep at room temperature for the best flavour.', 'Sauces, salads, curries and soups'),
  row('Vegetable', 'Bell Pepper', '#ffc6c0', 'Summer', [31, 1, 6, 0.3, 2.1, 4.2], [128, 157, 211, 46], 'Red peppers are the ripest and sweetest. Values shown are for red.', 'Roasting, stuffing and stir-fries'),
  row('Vegetable', 'Sweet Potato', '#ffd2a0', 'Autumn', [86, 1.6, 20.1, 0.1, 3, 4.2], [2, 709, 337, 11], 'Store somewhere cool and dark, not in the fridge.', 'Baking, mash, wedges and curries'),
  row('Vegetable', 'Cucumber', '#cdebc0', 'Summer', [15, 0.7, 3.6, 0.1, 0.5, 1.7], [3, 5, 147, 7], 'Firm and evenly green is best. Eat within a week.', 'Raita, salads, pickles and water'),
  row('Vegetable', 'Cauliflower', '#f3efcf', 'Autumn', [25, 1.9, 5, 0.3, 2, 1.9], [48, 0, 299, 57], 'Look for creamy white, compact heads with green leaves.', 'Roasting, curries, rice and soup'),
  row('Vegetable', 'Kale', '#cdebc0', 'Winter', [35, 2.9, 4.4, 1.5, 4.1, 0.8], [93, 241, 348, 62], 'Smaller leaves are milder. Massage with oil for salads.', 'Crisps, soups and salads'),
  row('Vegetable', 'Beetroot', '#ffc3d6', 'Autumn', [43, 1.6, 9.6, 0.2, 2.8, 6.8], [5, 2, 325, 109], 'Small, firm beets are sweetest. The leaves are edible.', 'Roasting, salads, dips and brownies'),
  row('Vegetable', 'Green Peas', '#cdebc0', 'Spring', [81, 5.4, 14.5, 0.4, 5.7, 5.7], [40, 38, 244, 65], 'Frozen peas are picked at their best and keep most nutrients.', 'Pilau, soups, risotto and mash'),
  row('Vegetable', 'Eggplant', '#e2d3f5', 'Summer', [25, 1, 5.9, 0.2, 3, 3.5], [2, 1, 229, 22], 'Glossy, tight skin and a green stem mean it is fresh.', 'Baingan bharta, moussaka and grilling'),
];

/** Adult daily values used on US food labels. */
export const nutrients = {
  vitC: { label: 'Vitamin C', unit: 'mg', daily: 90, why: 'Supports the immune system and helps you absorb iron from plants.' },
  vitA: { label: 'Vitamin A', unit: 'µg', daily: 900, why: 'Supports normal vision, skin and the immune system.' },
  potassium: { label: 'Potassium', unit: 'mg', daily: 4700, why: 'Helps muscles work and keeps fluids in balance.' },
  folate: { label: 'Folate', unit: 'µg', daily: 400, why: 'Helps make new cells. It is especially important before and during early pregnancy.' },
  fiber: { label: 'Fibre', unit: 'g', daily: 28, why: 'Supports digestion and helps you feel full.' },
  protein: { label: 'Protein', unit: 'g', daily: 50, why: 'Builds and repairs muscle and other tissue.' },
};
