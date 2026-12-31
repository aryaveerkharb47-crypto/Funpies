import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import BuzoChat from '../components/buzo/BuzoChat.jsx';
import ChefPhoto from '../components/cinema/ChefPhoto.jsx';
import { useBuzo } from '../components/buzo/BuzoProvider.jsx';

export default function AskBuzo() {
  const { turns, send, reset } = useBuzo(), { state } = useLocation(), navigate = useNavigate(), asked = useRef(false);
  // A question brought from another page is asked once, then forgotten, so refreshing does not repeat it.
  useEffect(() => {
    if (!state?.ask || asked.current) return;
    asked.current = true;
    navigate('/buzo', { replace: true, state: null });
    send(state.ask);
  }, [state, navigate, send]);
  return (
    <section className="overflow-hidden bg-mist pt-24 pb-4 sm:pb-8"><div className="wrap grid gap-x-8 lg:h-[calc(100dvh-128px)] lg:min-h-[600px] lg:grid-cols-[5fr_7fr]">
      <div className="flex min-h-0 flex-col justify-center gap-5 pb-5 lg:pb-0">
        <div>
          <h1 className="title-xl">Ask Buzo</h1>
          <p className="mt-2 max-w-md sm:text-lg lg:mt-3">Let’s transform everyday ingredients into extraordinary culinary experiences.</p>
        </div>
        <ChefPhoto className="max-sm:hidden lg:mx-0" />
      </div>
      <div className="flex h-[calc(100dvh-120px)] min-h-[480px] flex-col overflow-hidden rounded-tile bg-cream lg:h-full lg:min-h-0">
        {turns.length > 0 && <div className="flex shrink-0 justify-end border-b-2 border-mist p-2"><button onClick={reset} className="btn min-h-11 px-4 text-[15px] hover:bg-mist"><RotateCcw size={17} />New chat</button></div>}
        <BuzoChat />
      </div>
    </div></section>
  );
}
