import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { MessageSquare, Printer } from 'lucide-react';
import { api, useLoad } from '../lib/api.js';
import FoodView from '../components/FoodView.jsx';
import { LogoLoader } from '../components/Logo.jsx';
import { Comments, LikeButton, SaveButton, ShareButton, useSocial } from '../components/Social.jsx';
import { useBuzo } from '../components/buzo/BuzoProvider.jsx';
import { Notice } from '../components/ui.jsx';

function Loaded({ recipe }) {
  const social = useSocial(recipe), { food } = recipe, { setPage, openDock } = useBuzo();
  // Lets Buzo know which recipe the visitor is looking at.
  useEffect(() => { setPage({ slug: recipe.slug, name: food.name }); return () => setPage(null); }, [recipe.slug, food.name, setPage]);
  useEffect(() => { document.title = `${food.name} | FUNPIES`; }, [food.name]);
  return (
    <>
      <FoodView food={food} photo={recipe.photo} actions={<>
        <LikeButton social={social} /><SaveButton social={social} /><ShareButton title={food.name} text={food.tagline} />
        <a href="#comments" className="btn btn-soft"><MessageSquare size={20} />{social.comments} <span className="sr-only">comments</span></a>
        <button className="btn btn-soft" onClick={() => window.print()}><Printer size={20} />Print</button>
        <button className="btn btn-main pl-2" onClick={openDock}><img src="/buzo-face.webp" alt="" width="36" height="36" className="size-9 rounded-full bg-mist" />Ask Buzo</button>
        {social.error && <p role="alert" className="w-full font-semibold text-clay">{social.error}</p>}
        {recipe.source === 'ai' && <p className="w-full text-[15px]">Written by AI. Check cooking temperatures and allergens before you serve it.</p>}
      </>} />
      <Comments slug={recipe.slug} onCount={social.setComments} />
    </>
  );
}

export default function Recipe() {
  const { slug } = useParams(), { state } = useLocation();
  const ready = state?.recipe?.slug === slug ? state.recipe : null;
  const { data, error, retry } = useLoad(() => (ready ? Promise.resolve(ready) : api.recipe(slug)), slug);
  const recipe = data?.slug === slug ? data : ready;
  if (recipe) return <Loaded key={slug} recipe={recipe} />;
  if (error) return (
    <div className="px-4 pt-36 pb-20"><Notice title="We could not open this recipe" action={<><button className="btn btn-main" onClick={retry}>Try again</button><Link className="btn btn-soft" to="/recipes">All recipes</Link></>}>{error.message}</Notice></div>
  );
  return <div className="pt-28"><LogoLoader label="Setting the table" /></div>;
}
