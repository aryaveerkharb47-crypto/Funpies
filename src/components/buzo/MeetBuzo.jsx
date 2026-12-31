import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Rise } from '../ui.jsx';
import ChefPhoto from '../cinema/ChefPhoto.jsx';

const ASKS = ['I have eggs, rice and spinach', 'Make butter chicken vegetarian', 'Teach me to poach an egg'];

/** Homepage introduction. A question asked here opens the full chat. */
export default function MeetBuzo() {
  const [text, setText] = useState(''), navigate = useNavigate();
  const ask = (q) => q.trim() && navigate('/buzo', { state: { ask: q.trim() } });
  return (
    <section className="overflow-hidden bg-mist"><div className="wrap grid items-center gap-x-10 lg:grid-cols-[5fr_6fr]">
      <Rise className="order-2 pb-16 lg:order-1 lg:py-24"><ChefPhoto /></Rise>
      <Rise className="order-1 py-16 lg:order-2 lg:py-24">
        <h2 className="title-xl">Meet Buzo, your AI chef.</h2>
        <p className="mt-5 max-w-lg text-lg sm:text-xl">Tell him what’s in your fridge, what you’re craving or what just went wrong in the pan, and he’ll sort it out with you.</p>
        <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="mt-8 flex max-w-xl items-center gap-2 rounded-full bg-white p-2 pl-6 focus-within:ring-4 focus-within:ring-leaf/40">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Ask Buzo a question" placeholder="Ask Buzo about food" enterKeyHint="send" className="min-w-0 flex-1 bg-transparent py-2 font-semibold outline-none placeholder:font-medium placeholder:text-[#66796d]" />
          <button aria-label="Ask Buzo" className="btn btn-main size-12 shrink-0 p-0"><ArrowUp size={22} /></button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">{ASKS.map((q) => <button key={q} onClick={() => ask(q)} className="chip whitespace-normal">{q}</button>)}</div>
      </Rise>
    </div></section>
  );
}
