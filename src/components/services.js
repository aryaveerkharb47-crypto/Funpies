/** The ten services, in menu order. The menu, footer and page titles all read from here. */
const photo = (id) => `https://images.unsplash.com/photo-${id}`;
export const SERVICES = [
  { to: '/', name: 'Home', about: 'Where every meal begins', photo: photo('1600565193348-f74bd3c7ccdf') },
  { to: '/generate', name: 'Cook with Buzo', about: 'AI Recipe Generator', photo: photo('1551218808-94e220e084d2') },
  { to: '/recipes', name: 'Discover Flavours', about: 'Explore Recipes', photo: photo('1603894584373-5ac82b2ae398') },
  { to: '/planner', name: 'My Meal Studio', about: 'Meal Planner', photo: photo('1623428187969-5da2dcea5ebf') },
  { to: '/diets', name: 'Eat Well', about: 'Explore Diets', photo: photo('1540189549336-e6e99c3679fe') },
  { to: '/produce', name: 'Fresh & Natural', about: 'Fruits & Vegetables', photo: photo('1610832958506-aa56368176cf') },
  { to: '/nutrition', name: 'Nutrition Lab', about: 'Nutrition', photo: photo('1512621776951-a57141f2eefd') },
  { to: '/saved', name: 'My Cookbook', about: 'Saved Recipes', photo: photo('1467003909585-2f8a72700288') },
  { to: '/collections', name: 'The Premium Table', about: 'Premium Collections', photo: photo('1663530761401-15eefb544889') },
  { to: '/pricing', name: 'Membership Plans', about: 'Pricing', photo: photo('1577219491135-ce391730fb2c') },
];
/** [address, title] pairs for the browser tab. */
export const NAV = [...SERVICES.map((s) => [s.to, s.to === '/' ? s.name : `${s.name}: ${s.about}`]), ['/buzo', 'Ask Buzo']];
/** The desktop bar follows the same order, for as many as fit. The menu always lists all ten. */
export const BAR = SERVICES.slice(1, 6);
