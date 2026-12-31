/**
 * The kitchen meal library behind the example plans.
 * Tags: v vegan, o vegetarian, p pescatarian, g gluten-free, h high-protein, m Mediterranean, d DASH.
 * Energy (kcal) and protein (g) are estimates per adult portion.
 */
const T = (tags) => (tags.includes('v') ? tags + 'op' : tags.includes('o') ? tags + 'p' : tags);
const meals = (list) => list.map(([name, description, kcal, protein, tags]) => ({ name, description, kcal, protein, tags: T(tags) }));

export const mealLibrary = {
  breakfast: meals([
    ['Berry overnight oats', 'Oats soaked in soya milk with chia and berries', 390, 15, 'vmd'],
    ['Avocado toast with seeds', 'Wholegrain toast, lemony avocado and pumpkin seeds', 380, 12, 'vm'],
    ['Tofu scramble', 'Turmeric tofu with peppers, spinach and potatoes', 370, 24, 'vghd'],
    ['Greek yogurt and fruit', 'Thick yogurt with fruit, walnuts and a little honey', 360, 23, 'oghmd'],
    ['Vegetable poha', 'Flattened rice with peas, peanuts, turmeric and lemon', 370, 10, 'vg'],
    ['Spinach omelette', 'Two eggs with spinach, tomato and baked beans', 400, 27, 'ogh'],
    ['Peanut butter banana porridge', 'Creamy oats with banana and peanut butter', 430, 15, 'vd'],
    ['Moong dal chilla', 'Savoury lentil pancakes with mint chutney', 350, 20, 'vghd'],
    ['Smoked salmon and egg plate', 'With new potatoes, cucumber and dill yogurt', 420, 31, 'pghm'],
    ['Mango chia pudding', 'Coconut and soya milk set with chia and mango', 340, 11, 'vg'],
  ]),
  lunch: meals([
    ['Rainbow salad bowl', 'Chickpeas, avocado and crunchy vegetables', 480, 16, 'vgmd'],
    ['Lentil and vegetable soup', 'Red lentils, carrot and cumin with wholegrain bread', 460, 22, 'vmd'],
    ['Paneer and quinoa salad', 'Grilled paneer, quinoa, cucumber and mint', 560, 29, 'ogh'],
    ['Hummus and roast veg wrap', 'Peppers, courgette and hummus in a wholewheat wrap', 510, 16, 'vm'],
    ['Rajma with brown rice', 'Kidney beans in a gentle tomato and ginger sauce', 530, 20, 'vgd'],
    ['Tuna and white bean salad', 'With red onion, parsley and olive oil', 470, 36, 'pghm'],
    ['Chicken and avocado grain bowl', 'Brown rice, black beans, corn and lime', 590, 41, 'ghd'],
    ['Greek salad with chickpeas', 'Tomato, cucumber, olives and feta', 480, 19, 'ogm'],
    ['Sesame tofu rice bowl', 'Baked tofu, edamame, carrot and tamari', 560, 30, 'vgh'],
    ['Spinach and feta baked potato', 'Crisp skin, yogurt and a green salad', 490, 20, 'og'],
  ]),
  dinner: meals([
    ['Vegetable coconut curry', 'Cauliflower, peas and potato with basmati rice', 610, 15, 'vg'],
    ['Baked salmon with greens', 'New potatoes, broccoli and lemon', 620, 41, 'pghmd'],
    ['Chickpea and spinach stew', 'Tomatoes, garlic and smoked paprika with couscous', 570, 22, 'vmd'],
    ['Grilled chicken souvlaki', 'With tzatziki, salad and warm pitta', 610, 46, 'hm'],
    ['Black bean chilli', 'Peppers, corn and cocoa over brown rice', 580, 22, 'vgd'],
    ['Paneer tikka with pilau', 'Charred paneer, peppers and pea rice', 660, 29, 'ogh'],
    ['Tofu and broccoli stir-fry', 'Ginger, tamari and cashews with rice', 590, 30, 'vghd'],
    ['Stuffed peppers', 'Rice, lentils, herbs and toasted pine nuts', 540, 19, 'vgm'],
    ['Prawn and tomato linguine', 'Garlic, chilli and parsley in olive oil', 600, 35, 'phm'],
    ['Dal tadka with roti', 'Yellow lentils, cumin and a cucumber salad', 560, 24, 'vd'],
    ['Turkey and vegetable stir-fry', 'Lean turkey, peppers and sugar snaps with rice', 580, 42, 'ghd'],
    ['Mushroom and pea risotto', 'Creamy rice with lemon and hard cheese', 590, 18, 'og'],
  ]),
  snack: meals([
    ['Apple and peanut butter', 'Crisp slices with a spoonful of peanut butter', 200, 5, 'vgd'],
    ['Hummus and vegetable sticks', 'Carrot, cucumber and pepper', 180, 7, 'vgmd'],
    ['Cottage cheese and pineapple', 'Creamy, sweet and filling', 170, 16, 'oghd'],
    ['Roasted chickpeas', 'Crunchy, with paprika and lemon', 190, 9, 'vgmd'],
    ['Fruit and almonds', 'A piece of fruit with a small handful of nuts', 210, 6, 'vgmd'],
    ['Boiled egg and tomatoes', 'Two eggs with cherry tomatoes', 170, 13, 'ogh'],
    ['Edamame with sea salt', 'Steamed young soya beans', 180, 17, 'vgh'],
    ['Yogurt with seeds', 'Plain yogurt, pumpkin seeds and berries', 190, 14, 'oghm'],
  ]),
};

export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];
export const mealsFor = (slot, tag) => mealLibrary[slot].filter((m) => m.tags.includes(tag));

/** Builds a varied example plan for a diet. A different seed gives a different plan. */
export function examplePlan(diet, dayCount, seed = 0) {
  const labels = dayCount === 1 ? ['Today'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return {
    source: 'kitchen', title: `${diet.name} ${dayCount === 1 ? 'day' : 'week'}`, summary: diet.line, caution: diet.watch, shopping: [], tips: [],
    days: labels.map((label, day) => ({
      label,
      ...Object.fromEntries(SLOTS.map((slot, i) => {
        const pool = mealsFor(slot, diet.tag);
        return [slot, pool[(day + seed + i) % pool.length]];
      })),
    })),
  };
}
