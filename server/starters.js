import { FoodSchema } from './schemas.js';
import { kitchenRecipes } from './data/recipes.js';

export const slugify = (s) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'food';
export const normalise = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** The starter library. Each entry goes through the same schema as AI output. */
export const starters = kitchenRecipes.map(({ photo, ...food }) => ({ slug: slugify(food.name), key: `kitchen:${normalise(food.name)}`, photo: photo ?? null, food: FoodSchema.parse(food) }));
