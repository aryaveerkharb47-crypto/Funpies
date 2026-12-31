import { app, withPreview } from '../server/app.js';

/*
 * FUNPIES on Vercel: one function answers every /api address. vercel.json sends the requests here.
 * The pages themselves are plain files. Only link previews (WhatsApp, Facebook and others) ask this function for a page.
 */
const SHELL = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>FUNPIES by Buzo | AI recipes, food and diets</title>
<meta name="description" content="Meet Buzo, your AI chef. Type any dish, fruit, vegetable or drink and get a full recipe, nutrition, swaps and ideas."></head><body></body></html>`;
app.use(async (req, res) => res.type('html').send(await withPreview(SHELL, req.path)));

export default app;
