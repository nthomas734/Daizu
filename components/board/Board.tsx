'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BookDrink, Pour, ServiceMenu } from '@/lib/menu';
import { availablePairs, tonight } from './ordering';
import { COCKTAILS, DRINKS, HIGHBALL_SPIRITS } from '@/lib/menu';
import { Logo } from '../Logo';
import { Art } from '../GlassIcon';
import { makeBoard, match } from './project';
import { hardware } from './fall';
import './board.css';

type Side = 'cafe' | 'bar';
export type Step = { side: Side; by: string | null; sel: [string, string][]; all: boolean; page: number; directWine?: boolean };
export type Choice = { item: BookDrink | Pour | (typeof COCKTAILS)[number]; surprise?: boolean; from?: "index" | "cocktails" };
export const first = (side: Side): Step => ({ side, by: null, sel: [], all: false, page: 0 });

export function Bean({ toggle, guest, tablet }: { toggle: () => void; guest: boolean; tablet: boolean }) {
  const [pet, setPet] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function tap() {
    if (pet === 3 || document.querySelector('#dez .portal')) return;
    clearTimeout(timer.current);
    if (!pet) hardware.warm();
    setPet(pet + 1);
    timer.current = setTimeout(
      () => {
        setPet(0);
        if (pet === 2) toggle();
      },
      pet === 2 ? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 485) : 1500,
    );
  }
  return (
    <button
      id="bean"
      className="bean"
      aria-label="Pet Bean"
      disabled={guest}
      aria-hidden={guest}
      data-pet={pet || undefined}
      onClick={tap}
    >
      <Logo color="currentColor" size={tablet ? 48 : 42} />
    </button>
  );
}

export function Board({
  mode,
  step,
  lang,
  guest,
  tablet,
  menu,
  selected,
  navigate,
  house,
  pick,
}: {
  mode: Side;
  step: Step | null;
  lang: 'jp' | 'en';
  guest: boolean;
  tablet: boolean;
  menu: ServiceMenu;
  selected: string | null;
  navigate: (s: Step | null) => void;
  house: (name: string) => void;
  pick: (item: Choice) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const renderer = useRef<ReturnType<typeof makeBoard> | null>(null);
  const recipes = guest ? [] : menu.recipes.filter((d) => d.side === mode);
  const pours = menu.pours.filter((p) => p.qty > 0);
  const specials = mode === 'bar' ? tonight(menu, guest) : [];
  const items = [
    ...specials.map(({ id, name, board_name }) => ({
      recipeId: id, name, display: board_name, jp: board_name,
    })),
    ...(mode === 'bar' ? COCKTAILS : DRINKS).filter((i) =>
      !menu.off.includes(i.name) && (i.name !== 'HOUSE HIGHBALL' || availablePairs(menu, HIGHBALL_SPIRITS).length),
    ),
  ];
  // Catalog polling must not redraw or cut short the everyday opening.
  const content = JSON.stringify({
    mode, more: step, lang, visitor: guest, items, tablet,
    recipes: step ? recipes : [],
    pours: step ? pours : [],
  });
  useLayoutEffect(() => {
    const host = ref.current!;
    if (!renderer.current) renderer.current = makeBoard(host);
    const board = renderer.current;
    const draw = () => board.draw(JSON.parse(content));
    const mask = host.querySelector('.portal');
    if (!mask) {
      draw();
      return;
    }
    const observer = new MutationObserver(() => {
      if (!mask.isConnected) {
        observer.disconnect();
        draw();
      }
    });
    observer.observe(host, { childList: true });
    return () => observer.disconnect();
  }, [content]);
  useEffect(() => () => renderer.current?.clear(), []);
  useLayoutEffect(() => {
    ref.current
      ?.querySelectorAll<HTMLElement>('[data-drink]')
      .forEach((b) => b.classList.toggle('selected', b.dataset.drink === selected));
  }, [selected, content]);
  function click(button: HTMLElement) {
    const { act, v = '', drink } = button.dataset;
    if (ref.current?.querySelector('.portal')) return;
    if (act === 'pick' && v) {
      const item = specials.find((d) => String(d.id) === v);
      if (item) pick({ item });
      return;
    }
    if (act === 'pick' && drink) {
      house(drink);
      return;
    }
    if (!step) return;
    const next = { ...step, sel: [...step.sel] };
    const list = () => recipes.filter((d) => next.sel.every(([key, val]) => match(d, key, val)));
    switch (act) {
      case 'mback':
        if (guest || next.directWine) return navigate(null);
        if (next.page) next.page--;
        else if (next.all) next.all = false;
        else if (next.sel.length) {
          next.sel.pop();
          next.page = 0;
        } else if (next.by) next.by = null;
        else return navigate(null);
        break;
      case 'mby':
        next.by = v;
        next.page = 0;
        break;
      case 'mx': {
        next.sel.push(v.split(':') as [string, string]);
        next.page = 0;
        next.all = false;
        const found = list();
        if (found.length === 1) return pick({ item: found[0] });
        break;
      }
      case 'mall':
        next.all = true;
        next.page = 0;
        break;
      case 'mpage':
        next.page = (next.page + 1) % Math.ceil(list().length / 7);
        break;
      case 'nextAxis':
        next.page = (next.page + 1) % Number(v);
        break;
      case 'shelfPage':
        next.page = (next.page + 1) % Math.ceil(pours.filter((p) => p.kind === step.by).length / 7);
        break;
      case 'msurprise':
        if (recipes.length)
          pick({ item: recipes[Math.floor(Math.random() * recipes.length)], surprise: true });
        return;
      case 'pickx':
      case 'pourDrink': {
        const item =
          act === 'pickx' ? recipes.find((r) => String(r.id) === v) : pours.find((p) => p.id === Number(v));
        if (item) pick({ item });
        return;
      }
      default:
        return;
    }
    navigate(next);
  }
  return (
    <div
      className="boardMount"
      ref={ref}
      onClick={(e) => {
        const button = (e.target as Element).closest<HTMLElement>('button[data-act]');
        if (button) click(button);
      }}
    />
  );
}
export function GuestLinks({ menu, navigate, household = false }: {
  menu: ServiceMenu;
  navigate: (s: Step) => void;
  household?: boolean;
}) {
  const kinds = household ? ['wine','beer','liquor'] :
    ['beer','wine'].filter(k=>menu.pours.some(p=>p.kind===k && p.qty>0));
  return kinds.length ? (
    <nav className={household?'guestExtras barExtras':'guestExtras'} aria-label="Other drinks">
      {kinds.map(k=>(
        <button key={k} onClick={()=>navigate({...first('bar'),by:k,directWine:household})}>
          <Art name={k==='liquor'?'rocks':k}/>
          {k[0].toUpperCase()+k.slice(1)}
        </button>
      ))}
    </nav>
  ) : null;
}
