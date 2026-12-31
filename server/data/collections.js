/** Premium collections (Plus and Pro). Each dish: "name|line|brief for Buzo". */
const photo = (id) => `https://images.unsplash.com/photo-${id}`;
const set = (id, title, line, photoId, dishes) => ({ id, title, line, photo: photo(photoId), dishes: dishes.map((d) => { const [name, about, brief] = d.split('|'); return { name, line: about, brief }; }) });

export const collections = [
  set('millet-mornings', 'Millet Mornings', 'Ancient grains, modern breakfasts.', '1525351484163-7529414344d8', [
    'Ragi Banana Pancakes|Earthy, soft and naturally sweet|Finger millet flour, ripe banana, no refined sugar, keep them fluffy',
    'Jowar Vegetable Upma|Savoury, peppery and filling|Cracked sorghum, curry leaves, plenty of vegetables, explain soaking',
    'Bajra Khichdi with Ghee|A bowl of winter comfort|Pearl millet and moong dal, one pot, gentle spices',
    'Foxtail Millet Lemon Pongal|Bright, soft and golden|Foxtail millet, lemon, cashew, black pepper',
    'Little Millet Fruit Bowl|Creamy with a crunchy top|Little millet cooked in milk or oat milk, fruit, toasted seeds',
    'Ragi Dosa with Tomato Chutney|Crisp edges, tangy dip|No-ferment batter for beginners, include the chutney']),
  set('twenty-minute-suppers', 'Twenty-Minute Suppers', 'Weeknight cooking with restaurant manners.', '1467003909585-2f8a72700288', [
    'Chilli Garlic Prawns with Greens|Sizzling, glossy and quick|Twenty minutes in total, one pan, vegetable-heavy',
    'Paneer Pepper Fry|Smoky with a serious crunch|High heat technique, keep the paneer soft, under twenty minutes',
    'Miso Mushroom Udon|Savoury depth in one bowl|Under twenty minutes, explain building umami',
    'Lemon Chickpea Orzo|Sunny, silky and meat-free|One pot, spinach, finish with lemon zest',
    'Harissa Eggs with Yogurt|Fiery, cool and very scoopable|Shakshuka style, wholegrain bread, serve from the pan',
    'Sesame Chicken Lettuce Cups|Crisp, saucy, hands-on|Lean minced chicken, water chestnuts, quick pickled carrot']),
  set('festive-but-lighter', 'Festive, but Lighter', 'Celebration food with better balance.', '1585937421612-70a008356fbe', [
    'Baked Dahi Vada|Pillowy, cool and tangy|Baked or air-fried lentil dumplings, less oil, layered chutneys',
    'Date and Nut Ladoo|No added sugar, all the joy|Dates, almonds, sesame, roll and chill',
    'Oven Samosa with Mint Chutney|Shatteringly crisp, not deep-fried|Wholewheat pastry, pea and potato filling, baking technique',
    'Saffron Yogurt Phirni|Silky and lightly sweet|Reduced sugar, set with yogurt, cardamom and pistachio',
    'Vegetable Dum Biryani|Fragrant layers, generous vegetables|Brown basmati option, sealed pot technique, less ghee',
    'Grilled Pineapple Chaat|Charred, sweet and salty|Chaat masala, herbs, lime, serve warm']),
  set('gut-friendly-bowls', 'Fibre-Rich Bowls', 'Colour, crunch and a happy tummy.', '1512621776951-a57141f2eefd', [
    'Rainbow Lentil Bowl|Five colours, three textures|Aim for at least 12 g fibre per serving, warm spiced lentils',
    'Kimchi Brown Rice Bowl|Tangy, toasty and bold|Add kimchi off the heat, egg or tofu on top',
    'Roasted Beet and Barley Bowl|Sweet, nutty and vivid|Pearl barley, yogurt dressing, herbs',
    'Black Bean Mango Bowl|Tropical with a kick|Brown rice or quinoa, lime, chilli, avocado',
    'Sprouted Moong Bhel|Crunchy street-food energy|Sprouted moong, puffed rice, tamarind, food safety for sprouts',
    'Warm Broccoli Peanut Bowl|Charred greens, creamy sauce|Peanut and lime sauce, soba or millet noodles']),
];
export const findDish = (ref) => {
  const [id, n] = String(ref).split('/');
  return collections.find((c) => c.id === id)?.dishes[Number(n)];
};
