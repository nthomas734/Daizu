'use client';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useViewport } from '@/lib/useViewport';
import { COCKTAILS, COLORS, DRINKS, RECIPES, COCKTAIL_RECIPES, type ServiceMenu } from '@/lib/menu';
import { Logo } from '../Logo';
import { Art } from '@/components/GlassIcon';
import { AheadStrip } from '@/components/AheadStrip';
import { Board, GuestLinks, Bean, first, type Step, type Choice } from './Board';
import './drinks-list.css';
import { Flight } from './Flight';
import { match } from './project';
import { CocktailOrder } from './CocktailOrder';
import { SpecialCard } from './SpecialCard';
import { rememberStep, readStep } from './return';
import { Confirmation } from '../Confirmation';

const empty: ServiceMenu = { hosting: false, off: [], milks: [], recipes: [], pours: [], ingredients: [] };

// Set to a colour such as '#0A0A0A' to hold the page colour still instead of following the field.
const PAGE_TONE: string | null = null;
const channels = (color: string) => (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number);

function PhoneViewport({ bg }: { bg: string }) {
  // An installed iPhone app can lay out one top inset short of the screen.
  // Whatever shows below the page takes the page colour, which used to change
  // in one step while the field faded. Walk it along the field's own timeline:
  // the 0.6s tone, under the falling board's light for as long as that is up.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const theme = document.querySelector('meta[name="theme-color"]');
    if (PAGE_TONE) {
      root.style.backgroundColor = PAGE_TONE;
      theme?.setAttribute('content', PAGE_TONE);
      return;
    }
    if (!root.style.backgroundColor) root.style.backgroundColor = bg;
    const goal = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
    const until = performance.now() + 8000;
    let frame = 0,
      still = 0,
      stamped = 0;
    function follow(now: number) {
      const tone = document.querySelector('#dez > .fieldTone');
      let rgb = tone ? channels(getComputedStyle(tone).backgroundColor) : goal;
      if (rgb.length < 3) rgb = goal;
      const lights = document.querySelectorAll('#dez > .fallLight');
      lights.forEach((light) => {
        const style = getComputedStyle(light);
        const over = channels(style.backgroundColor);
        const cover = Number(style.opacity);
        if (over.length === 3 && cover > 0) rgb = rgb.map((v, i) => v + (over[i] - v) * cover);
      });
      const arrived = !lights.length && rgb.every((v, i) => Math.abs(v - goal[i]) < 0.5);
      still = arrived ? still + 1 : 0;
      const done = still > 2 || now > until;
      const color = done ? bg : 'rgb(' + rgb.map(Math.round).join(',') + ')';
      root.style.backgroundColor = color;
      if (done || now - stamped > 80) {
        theme?.setAttribute('content', color);
        stamped = now;
      }
      if (!done) frame = requestAnimationFrame(follow);
    }
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [bg]);
  useLayoutEffect(
    () => () => {
      document.documentElement.style.removeProperty('background-color');
    },
    [],
  );
  // The fixed shell alone leaves the document no taller than the short window.
  // Until 1215434 the page flowed at 100vh and the maker control sat in the
  // corner. One inset of extra document height is the usual remedy. Not yet
  // confirmed on a device. Harmless where the inset is 0.
  return (
    <style>{`
      html{overflow:hidden;overscroll-behavior:none;background-color:${bg};
           min-height:calc(100% + env(safe-area-inset-top,0px))}
      body{position:fixed;inset:0;min-height:0!important;
           overscroll-behavior:none;display:flex;flex-direction:column;background:none!important}
    `}</style>
  );
}

export function Menu({ guest = false }: { guest?: boolean }) {
  const router = useRouter();
  const tablet = useViewport() === 'tablet' && !guest;
  const [mode, setMode] = useState<'bar' | 'cafe'>(guest ? 'bar' : 'cafe');
  const [kiosk, setKiosk] = useState(false);
  const [lang, setLang] = useState<'jp' | 'en'>(guest ? 'en' : 'jp');
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState(empty);
  const [step, setStep] = useState<Step | null>(null);
  const [choice, pick] = useState<Choice | null>(null);
  const [ticket, setTicket] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [refresh, reload] = useState(0);
  useLayoutEffect(() => {
    const q = new URLSearchParams(location.search);
    if (guest) {
      const id = q.get('ticket');
      setTicket(id && /^\d+$/.test(id) ? id : null);
      return;
    }
    const bar = location.pathname === '/bar';
    setKiosk(bar);
    let saved = '';
    try { saved = sessionStorage.getItem('daizu-side') || ''; } catch {}
    const side = bar || (q.get('mode') || saved) === 'bar' ? 'bar' : 'cafe';
    setMode(side);
    if (!bar) { try { sessionStorage.setItem('daizu-side', side); } catch {} }
    const previous = readStep(q.get('resume'));
    if (previous && previous.side === side) {
      setStep(previous);
      setMode(previous.side);
      setLang('en');
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLang('en');
      return;
    }
    const timer = setTimeout(() => setLang('en'), 1400);
    return () => clearTimeout(timer);
  }, [guest]);
  useEffect(() => {
    let stop = false,
      working = false;
    async function check() {
      if (working || document.hidden || stop) return;
      working = true;
      try {
        const r = await fetch(guest ? '/api/guest' : '/api/service', { cache: 'no-store' });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!guest && process.env.NODE_ENV !== 'production') {
          const dev = await fetch('/api/out-of-stock').then((r) => r.json());
          if (dev.outOfStock) data.off = [...new Set([...data.off, ...dev.outOfStock.drinks])];
        }
        if (!stop) {
          setLoaded(true);
          setFailed(false);
          setMenu(data);
        }
      } catch {
        if (stop || document.hidden) return;
        setFailed(true);
        if (guest) return;
        // WebKit cancels requests before pagehide on a hard navigation.
        // Only request fallback stock if this board draws another frame.
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (stop || document.hidden) return;
        try {
          const fallback = await fetch('/api/out-of-stock', { cache: 'no-store' });
          if (!fallback.ok) return;
          const { outOfStock } = await fallback.json();
          if (!stop && outOfStock) setMenu((prev) => ({ ...prev, off: outOfStock.drinks }));
        } catch {
          // Keep the last menu and allow a manual retry.
        }
      } finally {
        working = false;
      }
    }
    check();
    const timer = setInterval(check, 12000);
    document.addEventListener('visibilitychange', check);
    return () => {
      stop = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [guest, refresh]);
  const privateMenu = !!step && !step.directWine && !guest;
  const palette = mode === 'bar' ? COLORS.bar : COLORS.cafe;
  const bg = privateMenu ? (mode === 'bar' ? '#421821' : '#10241D') : palette.bg;
  useEffect(() => {
    // On phones PhoneViewport moves this with the page colour.
    if (tablet) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }, [bg, tablet]);
  function navigate(next: Step | null) {
    setSelected(null);
    setLang('en');
    setStep(next);
  }
  function house(name: string) {
    if (guest) {
      const item = COCKTAILS.find((x) => x.name === name);
      if (item) pick({ item });
    } else if (tablet && selected !== name) setSelected(name);
    else router.push('/customize/' + encodeURIComponent(name) + (mode === 'bar' ? kiosk ? '?from=bar&kiosk=1' : '?from=bar' : ''));
  }
  if (guest && ticket)
    return (
      <Confirmation
        guest
        id={ticket}
        onReturn={(cancelled) => {
          if (!cancelled) navigate(null);
          history.replaceState(null, '', '/guest');
          setTicket(null);
          reload((r) => r + 1);
        }}
      />
    );
  if (guest && !menu.hosting)
    return (
      <div className="closedBar">
        <Logo size={48} color={palette.brass} />
        <p>{failed ? 'Can’t reach the bar.' : loaded ? 'The bar is closed.' : 'daizu'}</p>
      </div>
    );
  // Keep the menu mounted underneath the order. Both scrolling surfaces
  // retain their position, including when a replacement offer arrives.
  let flight = null;
  if (privateMenu && step?.side === 'bar' && (step.by === 'list' || step.sel.length)) {
    const drinks = menu.recipes.filter(d => d.side === 'bar' &&
      step.sel.every(([axis, value]) => match(d, axis, value)));
    const guided = step.by !== 'list';
    // Preserve the board's second question for broad matches.
    if (!guided || step.sel.length > 1 || drinks.length <= 8 || step.all || choice?.from) {
      const back = () => navigate(!guided ? first('bar') : step.all ?
        { ...step, all: false } : { ...step, sel: step.sel.slice(0, -1), page: 0 });
      flight = <>
        <PhoneViewport bg={bg} />
        <Flight drinks={drinks.sort((a,b) => (a.flight?.rank ?? Infinity) - (b.flight?.rank ?? Infinity))}
          guided={guided} back={back} covered={!!choice} failed={failed} retry={()=>reload(x=>x+1)}
          serve={(item, from) => pick({ item, from })} />
      </>;
    }
  }
  if (choice) {
    const sent = (id: number) => {
      if (!guest) {
        rememberStep(id, step);
        router.push('/confirm/' + id + (mode === 'bar' ? kiosk ? '?from=bar&kiosk=1' : '?from=bar' : ''));
        return;
      }
      history.replaceState(null, '', '/guest?ticket=' + id);
      setTicket(String(id));
      pick(null);
    };
    const refreshMenu = () => reload(r => r + 1);
    const { item, surprise } = choice;
    if (!('kind' in item) || (item.kind === 'recipe' && item.side === 'bar')) {
      return <>{flight}<CocktailOrder key={'kind' in item ? item.id : item.name}
        initial={item} guest={guest} service={menu} featured={!step} flightBack={privateMenu ? choice.from ?? (step?.by ? 'back' : 'secret menu') : undefined}
        refresh={refreshMenu} back={() => pick(null)} surprise={surprise} sent={sent} /></>;
    }
    return (
      <SpecialCard
        key={item.kind + ':' + item.id}
        refresh={refreshMenu}
        choice={choice}
        guest={guest}
        menu={menu}
        step={step}
        pick={pick}
        sent={sent}
      />
    );
  }
  if (flight) return <>{flight}</>;
  if (!guest && step?.by === 'liquor') {
    const stock = menu.ingredients.filter(i=>i.group_name==='Spirits' && i.on_hand);
    return <main className="bar-list maker-list">
      <PhoneViewport bg={COLORS.bar.bg} />
      <div className="list-inner">
        <div className="list-top"><button onClick={()=>navigate(null)}>← Bar menu</button><Logo size={33} color="currentColor"/></div>
        <div className="list-title"><h1>liquor</h1></div>
        <div className="drink-scroll">
          {stock.map(i=><div className="drink-line" key={i.id}>
            <Art name="rocks" size={48}/><span><strong>{i.name}</strong>{i.bottle&&<small>{i.bottle}</small>}</span>
          </div>)}
          {failed?<button onClick={()=>reload(x=>x+1)}>Couldn’t refresh. Try again</button>:!loaded?<p>Checking stock…</p>:!stock.length&&<p>No spirits on hand.</p>}
        </div>
      </div>
    </main>;
  }
  const header = (
    <header className="mast">
      <div className="brand">
        <Bean key={mode} toggle={() => navigate(step ? null : first(mode))} guest={guest} tablet={tablet} />
        <div className="names">
          <h1>daizu</h1>
          <span>大豆</span>
        </div>
      </div>
      {!guest && !kiosk && !step && (
        <button
          className="modebtn"
          onClick={() => {
            navigate(null);
            const next = mode === 'bar' ? 'cafe' : 'bar';
            setMode(next);
            try { sessionStorage.setItem('daizu-side', next); } catch {}
            const url = new URL(location.href);
            url.searchParams.set('mode', next);
            url.searchParams.delete('resume');
            window.history.replaceState(null, '', url.pathname + url.search);
          }}
        >
          {mode === 'bar' ? '→ cafe' : '→ bar'}
        </button>
      )}
    </header>
  );
  const board =
    step && !loaded && !failed ? null : (
      <Board
        mode={mode}
        step={step}
        lang={lang}
        guest={guest}
        tablet={tablet}
        menu={menu}
        selected={selected}
        navigate={navigate}
        house={house}
        pick={pick}
      />
    );
  const ahead = mode === 'cafe' && <AheadStrip palette={palette} />;
  const footer = (
    <>
      {!guest && mode === 'bar' && !step && !selected && <GuestLinks menu={menu} navigate={navigate} household />}
      <p className="forbean">— for bean&apos;s favorite human —</p>
    </>
  );
  return (
    <div
      data-finish="oxblood"
      className={tablet ? 'tabletFrame' : guest ? 'phoneFrame guestDemo' : 'phoneFrame daily'}
      style={tablet || guest ? { background: bg } : undefined}
    >
      {!tablet && <PhoneViewport bg={bg} />}
      <div id="dez" className={`app pal-${mode}${privateMenu ? '2' : ''} ${tablet ? 'tablet' : 'phone'}`}>
        {!tablet && <i className="fieldTone" aria-hidden="true" />}
        {tablet ? (
          <>
            {header}
            {ahead}
            <div className={'menu' + (selected ? ' preview' : '')}>
              {board}
              {selected && (
                <PreviewPane
                  drinkName={selected}
                  mode={mode}
                  palette={palette}
                  onCustomize={() => house(selected)}
                  onDismiss={() => setSelected(null)}
                />
              )}
            </div>
            {footer}
          </>
        ) : (
          <>
            {!guest && header}
            <div className="menu" key={mode}>
              {guest && header}
              {ahead}
              {board}
              {guest ? !step && <GuestLinks menu={menu} navigate={navigate} /> : footer}
            </div>
          </>
        )}
        {failed && (step || guest) && (
          <button className="retryMenu" onClick={() => reload((x) => x + 1)}>
            Couldn’t refresh. Try again
          </button>
        )}
        {!guest && (
          <BaristaDot
            mode={mode}
            onOpen={() => router.push(mode === 'bar' ? (kiosk ? '/barista?from=bar&kiosk=1' : '/barista?from=bar') : '/barista')}
            palette={palette}
          />
        )}
      </div>
    </div>
  );
}

function PreviewPane({
  drinkName,
  mode,
  palette,
  onCustomize,
  onDismiss,
}: {
  drinkName: string;
  mode: 'cafe' | 'bar';
  palette: typeof COLORS.cafe;
  onCustomize: () => void;
  onDismiss: () => void;
}) {
  const cocktail = mode === 'bar' ? COCKTAILS.find((c) => c.name === drinkName) : null;
  const coffee = mode === 'cafe' ? DRINKS.find((d) => d.name === drinkName) : null;
  const cocktailRecipe = cocktail ? COCKTAIL_RECIPES[cocktail.name] : null;
  const coffeeRecipe = coffee ? RECIPES[coffee.name] : null;

  if (!cocktail && !coffee) return null;

  const displayName = (cocktail?.name ?? coffee?.name ?? '').toLowerCase();
  const tagline = cocktail?.note ?? coffee?.note ?? '';

  return (
    <div
      style={{
        padding: '12px 4px',
        animation: 'previewFadeIn 350ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p
            style={{
              fontFamily: "'Geist Mono', monospace",
              fontSize: '10px',
              letterSpacing: '0.25em',
              color: palette.brass,
              textTransform: 'uppercase',
              margin: '0 0 4px',
              opacity: 0.7,
            }}
          >
            selected
          </p>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontWeight: 300,
              fontSize: '40px',
              color: palette.cream,
              margin: 0,
              letterSpacing: '-0.02em',
              lineHeight: 1.05,
            }}
          >
            {displayName}
          </h2>
          <p
            style={{
              fontStyle: 'italic',
              fontSize: '14px',
              color: palette.brass,
              opacity: 0.8,
              margin: '6px 0 0',
            }}
          >
            {tagline}
          </p>
        </div>
        <button
          onClick={onDismiss}
          aria-label="dismiss"
          style={{
            background: 'transparent',
            border: 'none',
            color: palette.brass,
            fontSize: '20px',
            cursor: 'pointer',
            padding: '4px 8px',
            opacity: 0.5,
            lineHeight: 1,
          }}
        >
          ×
        </button>
      </div>

      {cocktailRecipe && (
        <>
          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: `1px solid ${palette.brass}22`,
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <span style={{ ...{'--ink-paper':palette.bg}, display:'inline-flex' }}>
              <Art name={drinkName} size={48} color={palette.brass} />
            </span>
            <div>
              <p
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  color: palette.brass,
                  textTransform: 'uppercase',
                  margin: 0,
                  opacity: 0.7,
                }}
              >
                glassware
              </p>
              <p style={{ margin: '2px 0 6px', fontSize: '14px', color: palette.cream }}>
                {cocktailRecipe.glassLabel}
              </p>
              <p
                style={{
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: '10px',
                  letterSpacing: '0.2em',
                  color: palette.brass,
                  textTransform: 'uppercase',
                  margin: 0,
                  opacity: 0.7,
                }}
              >
                garnish
              </p>
              <p style={{ margin: '2px 0 0', fontSize: '14px', color: palette.cream }}>
                {cocktailRecipe.garnish}
              </p>
            </div>
          </div>

          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: `1px solid ${palette.brass}22` }}>
            <p
              style={{
                fontFamily: "'Geist Mono', monospace",
                fontSize: '10px',
                letterSpacing: '0.2em',
                color: palette.brass,
                textTransform: 'uppercase',
                margin: '0 0 8px',
                opacity: 0.7,
              }}
            >
              ingredients
            </p>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {cocktailRecipe.ingredients.map((ing, i) => (
                <li
                  key={i}
                  style={{
                    fontSize: '13px',
                    color: palette.cream,
                    padding: '4px 0',
                    opacity: 0.9,
                  }}
                >
                  ·{' '}
                  {ing
                    .replace(/^[\d¼½¾⅓⅔⅛]+[-–\s\d¼½¾⅓⅔⅛]*\s*(oz|ml|tsp|tbsp|dashes|dash|drops|drop)?\s*/i, '')
                    .trim()}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {coffeeRecipe && (
        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: `1px solid ${palette.brass}22` }}>
          <span style={{ float: 'right' }}>
            <Art name={drinkName} size={54} color={palette.brass} />
          </span>{' '}
          <p
            style={{
              fontFamily: "'Geist Mono', monospace",
              fontSize: '10px',
              letterSpacing: '0.2em',
              color: palette.brass,
              textTransform: 'uppercase',
              margin: '0 0 8px',
              opacity: 0.7,
            }}
          >
            {drinkName === 'DRIP COFFEE' ? 'pour-over' : 'ratio · ' + coffeeRecipe.ratio}
          </p>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {coffeeRecipe.base.map((ing, i) => {
              const label = /^double shot/i.test(ing)
                ? 'espresso'
                : ing
                    .replace(/^[\d¼½¾⅓⅔⅛]+[-–\s\d¼½¾⅓⅔⅛]*\s*(oz|ml|tsp|tbsp|dashes|dash|drops|drop)?\s*/i, '')
                    .trim();
              return (
                <li
                  key={i}
                  style={{
                    fontSize: '13px',
                    color: palette.cream,
                    padding: '4px 0',
                    opacity: 0.9,
                  }}
                >
                  · {label}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button
        onClick={onCustomize}
        style={{
          width: '100%',
          marginTop: '24px',
          background: palette.cream,
          color: palette.bg,
          border: 'none',
          padding: '14px',
          fontFamily: "'Geist Mono', monospace",
          fontSize: '12px',
          letterSpacing: '0.25em',
          fontWeight: 600,
          textTransform: 'uppercase',
          borderRadius: '2px',
          cursor: 'pointer',
        }}
      >
        customize order →
      </button>

      <style>{`
        @keyframes previewFadeIn {
          from { opacity: 0; transform: translateX(8px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BaristaDot — long-press the cup or shaker to enter /barista
// ─────────────────────────────────────────────────────────────────────────────
function BaristaDot({ mode, onOpen, palette }: {
  mode: 'bar' | 'cafe';
  onOpen: () => void;
  palette: { brass: string };
}) {
  const [pressing, setPressing] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startPress = () => {
    setPressing(true);
    pressTimer.current = setTimeout(() => {
      onOpen();
      setPressing(false);
    }, 350); // long-press = 350ms
  };

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
    setPressing(false);
  };

  return (
    <button
      onPointerDown={startPress}
      onPointerUp={cancelPress}
      onPointerLeave={cancelPress}
      onPointerCancel={cancelPress}
      onClick={e=>{ if(e.detail===0) onOpen(); }}
      aria-label="barista access (long press)"
      className="makerAccess"
      style={{
        bottom: 'var(--maker-bottom,14px)',
        right: 'max(14px, env(safe-area-inset-right))',
        width: '44px',
        height: '44px',
        borderRadius: '50%',
        background: 'transparent',
        border: 'none',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        zIndex: 50,
        WebkitTapHighlightColor: 'transparent',
        touchAction: 'manipulation',
        WebkitUserSelect: 'none',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <span
        style={{
          display: 'flex',
          opacity: pressing ? 0.9 : 0.35,
          transform: pressing ? 'scale(1.15)' : 'none',
          transition: 'all .2s ease',
        }}
      >
        <Art name={mode === 'bar' ? 'access' : 'cafeAccess'} size={20} color={palette.brass} />
      </span>
    </button>
  );
}
