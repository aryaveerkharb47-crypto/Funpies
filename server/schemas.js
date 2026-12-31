import { z } from 'zod';
import { FOCUS, PERSONAL } from '../shared/plans.js';
import { isLanguage } from '../shared/languages.js';

/** One shape for every search result, whether written by the kitchen or by the AI. */
export const FoodSchema = z.object({
  kind: z.enum(['dish', 'ingredient', 'ideas', 'not_food'])
    .describe('dish: a dish or drink with a recipe. ingredient: a raw or basic food. ideas: a broad theme such as "healthy breakfast". not_food: anything that is not about food.'),
  name: z.string().describe('Proper display name, max 6 words'),
  wikipediaTitle: z.string().nullable().describe('Title of the English Wikipedia article whose photo best shows this food, or null'),
  tagline: z.string().describe('One appetising sentence, max 14 words'),
  summary: z.string().describe('Two or three plain sentences'),
  cuisine: z.string().describe('For example "Indian" or "Global"'),
  difficulty: z.enum(['Easy', 'Medium', 'Advanced']),
  servings: z.number(),
  prepMinutes: z.number(),
  cookMinutes: z.number(),
  diets: z.array(z.enum(['Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'High-protein', 'Pescatarian'])),
  allergens: z.array(z.string()),
  ingredients: z.array(z.object({
    quantity: z.number().nullable().describe('Number only; null for "to taste"'),
    unit: z.string().describe('Metric or spoon/cup unit; empty for whole items'),
    item: z.string(),
    note: z.string().describe('Preparation note, or empty'),
  })),
  steps: z.array(z.object({
    title: z.string(),
    detail: z.string(),
    minutes: z.number().nullable(),
  })),
  tips: z.array(z.string()),
  nutrition: z.object({
    basis: z.string().describe('"per serving" or "per 100 g"'),
    calories: z.number(), protein: z.number(), carbs: z.number(), fat: z.number(),
    fiber: z.number(), sugar: z.number(), sodiumMg: z.number(),
  }),
  micronutrients: z.array(z.object({
    name: z.string(), amount: z.string().describe('With unit, e.g. "36 mg"'),
    dailyValue: z.number().describe('Percent of adult daily value'), role: z.string().describe('What it does, max 8 words'),
  })),
  benefits: z.array(z.object({ title: z.string(), detail: z.string() })),
  uses: z.array(z.string()).describe('Culinary uses or serving ideas'),
  storage: z.string().nullable().describe('How to choose and store it'),
  alternatives: z.array(z.object({ ingredient: z.string(), swap: z.string(), note: z.string() })),
  related: z.array(z.object({ name: z.string(), why: z.string().describe('Max 8 words') })),
});

const Meal = z.object({
  name: z.string(), description: z.string().describe('Max 14 words'),
  kcal: z.number(), protein: z.number(),
});

export const PlanSchema = z.object({
  title: z.string(),
  summary: z.string(),
  days: z.array(z.object({ label: z.string(), breakfast: Meal, lunch: Meal, dinner: Meal, snack: Meal })),
  shopping: z.array(z.object({ section: z.string(), items: z.array(z.string()) })),
  tips: z.array(z.string()),
  caution: z.string().nullable().describe('A nutrient or safety point to watch on this diet, or null'),
});

const text = (max) => z.string().trim().max(max);

const choice = (key) => z.enum(['', ...PERSONAL[key].choices]).default('');
const language = z.string().refine(isLanguage).default('en');

export const FoodRequest = z.object({
  query: text(160).min(2),
  mode: z.enum(['dish', 'ingredients']).default('dish'),
  focus: z.enum(['', ...FOCUS]).default(''),
  language,
  collection: text(60).default(''),
  spice: choice('spice'), style: choice('style'), equipment: choice('equipment'),
  protein: choice('protein'), budget: choice('budget'), batch: choice('batch'),
  servings: z.number().int().min(1).max(12).default(4),
  diet: text(40).default(''),
  avoid: text(120).default(''),
  maxMinutes: z.number().int().min(0).max(240).default(0),
});

export const PlanRequest = z.object({
  diet: text(40).min(2),
  days: z.union([z.literal(1), z.literal(7)]),
  people: z.number().int().min(1).max(10).default(2),
  age: z.enum(['adult', 'teen', 'child', 'older']).default('adult'),
  avoid: text(120).default(''),
  language,
});

export const CommentRequest = z.object({ name: text(30).min(1), body: text(600).min(1) });

/** One reply from Buzo: her words, any dishes she suggests, and what to ask next. */
export const ChatReplySchema = z.object({
  message: z.string().describe('What Buzo says. Short paragraphs. May use "- " or "1. " lists and **bold**. No headings, tables or links.'),
  recipes: z.array(z.object({
    name: z.string().describe('Dish name, max 6 words'),
    wikipediaTitle: z.string().nullable().describe('English Wikipedia article whose photo best shows this dish, or null'),
    tagline: z.string().describe('Max 12 words'),
    minutes: z.number().describe('Total time'),
    difficulty: z.enum(['Easy', 'Medium', 'Advanced']),
    diet: z.enum(['Vegan', 'Vegetarian', 'Pescatarian', 'Contains meat']),
    mainIngredients: z.array(z.string()).describe('3 to 6 main ingredients'),
  })).describe('0 to 3 dishes worth cooking. Empty when no dish is being suggested.'),
  suggestions: z.array(z.string()).describe('2 or 3 short follow-ups in the visitor\'s own voice, max 7 words each'),
});

/** An example plan that a visitor chose to keep. */
export const PlanSave = PlanSchema.extend({
  source: z.literal('kitchen'),
  request: z.object({ diet: text(40), days: z.number(), people: z.number(), age: z.string().max(10), avoid: text(120) }),
});

export const ChatRequest = z.object({ message: text(600).min(1), recipe: z.string().max(80).nullish(), language });

export const ProfileRequest = z.object({ name: text(40).min(1), language, diet: text(40), avoid: text(120) }).partial();
