'use client';

import { use, useEffect, useRef, useState } from 'react';
import { useHighball } from '@/components/board/useHighball';
import { useRouter } from 'next/navigation';
import {Art} from '@/components/GlassIcon';
import { currentEndpoint } from '@/lib/push';
import {
  COCKTAILS,
  COCKTAIL_NOTE_PLACEHOLDERS,
  COLORS,
  DRINKS,
  EXTRAS,
  Favorite,
  MILKS,
  MILK_DRINKS,
  NOTE_PLACEHOLDERS,
  STRENGTH_LEVELS,
  SWEETNESS_LEVELS,
  SYRUPS,
} from '@/lib/menu';
import { AHEAD_ORDER_KEY, AHEAD_TIME_KEY, BARISTA_NAME, earliestWant, fmtClock, hhmmOf, homeTime, nextMorning, slots, type Morning, type Mornings } from '@/lib/ahead';

export default function CustomizePage({
  params,
}: {
  params: Promise<{ drink: string }>;
}) {
  const { drink: drinkParam } = use(params);
  const router = useRouter();
  const fromBar = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('from') === 'bar'
    : false;
  const backUrl = fromBar ? '/?mode=bar' : '/';
  const drinkName = decodeURIComponent(drinkParam).toUpperCase();

  // Detect category — try cocktails first, then coffee
  const cocktail = COCKTAILS.find((c) => c.name === drinkName);
  const coffee = DRINKS.find((d) => d.name === drinkName);
  const isCocktail = !!cocktail;
  const drink = cocktail ?? coffee;

  const palette = isCocktail ? COLORS.bar : COLORS.cafe;
  const isMilkDrink = !isCocktail && MILK_DRINKS.includes(drinkName);
  const drip=drinkName==='DRIP COFFEE';
  const isHighball = drinkName === 'HOUSE HIGHBALL';
  const {spirit,setSpirit,spirits,lostPair,message:pairMessage}=useHighball(isHighball);

  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [name, setName] = useState('');
  // The name last ordered under on this phone: usuals are shown only for it
  const [phoneName, setPhoneName] = useState('');
  // 86'd in the bartender's settings: drawn struck through, not tappable
  const [off, setOff] = useState<{ milks: string[]; syrups: string[] }>({ milks: [], syrups: [] });

  // The last name used on this phone, so it isn't typed fresh every order
  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      if (saved) { setName(saved); setPhoneName(saved); }
    } catch {}
  }, []);

  // Coffee-only state
  const [temp, setTemp] = useState<'hot' | 'iced'>('hot');
  const [milk, setMilk] = useState<string | null>(isMilkDrink ? 'whole' : null);
  const [syrups, setSyrups] = useState<string[]>([]);
  const [sweetness, setSweetness] = useState('normal');
  const [extras, setExtras] = useState<string[]>([]);

  // Bar-only state
  const [strength, setStrength] = useState<'light' | 'standard' | 'strong'>('standard');
  const [quantity, setQuantity] = useState(1);

  // Shared
  const [notes, setNotes] = useState('');
  const [saveAsFav, setSaveAsFav] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Order ahead (coffee only): now, or the next morning at a time she picks.
  // His settings say whether he's taking them and what the earliest easy time is.
  const [mornings, setMornings] = useState<Mornings | null>(null);
  const [morning, setMorning] = useState<Morning | null>(null);
  const [when, setWhen] = useState<'now' | 'morning'>('now');
  const [wantAt, setWantAt] = useState<number | null>(null);
  useEffect(() => {
    if (isCocktail) return;
    setMorning(nextMorning());
    fetch('/api/mornings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { if (d.mornings) setMornings(d.mornings); })
      .catch(() => {});
  }, [isCocktail]);

  // Rotate notes placeholder
  const placeholders = isCocktail ? COCKTAIL_NOTE_PLACEHOLDERS : NOTE_PLACEHOLDERS;
  const [phIndex, setPhIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPhIndex((i) => (i + 1) % placeholders.length), 3500);
    return () => clearInterval(t);
  }, [placeholders.length]);

  // Load favorites for this drink
  useEffect(() => {
    fetch('/api/favorites')
      .then((r) => r.json())
      .then((d) => setFavorites(d.favorites || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch('/api/out-of-stock', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (!d.outOfStock) return;
        const o = { milks: d.outOfStock.milks || [], syrups: d.outOfStock.syrups || [] };
        setOff(o);
        setSyrups((prev) => prev.filter((x) => !o.syrups.includes(x)));
        setMilk((prev) => (prev && o.milks.includes(prev) ? MILKS.find((m) => !o.milks.includes(m.id))?.id ?? prev : prev));
      })
      .catch(() => {});
  }, []);

  // Only this phone's usuals: a party guest's favorite never comes back as
  // "the usual?" for someone else
  const matchingFavorites = favorites.filter(
    (f) => f.drink === drinkName && !!phoneName && f.customer?.trim().toLowerCase() === phoneName.trim().toLowerCase()
  );

  const removeFavorite = async (fav: Favorite) => {
    setFavorites((prev) => prev.filter((f) => f.id !== fav.id));
    await fetch(`/api/favorites?id=${fav.id}`, { method: 'DELETE' }).catch(() => {});
  };

  const applyFavorite = (fav: Favorite) => {
    if (fav.category === 'bar') {
      if (fav.strength) setStrength(fav.strength);
      if (fav.quantity) setQuantity(fav.quantity);
      if (fav.spirit) setSpirit(fav.spirit);
    } else {
      setTemp(drip?'hot':fav.temp);
      const favMilk = fav.milk ?? (isMilkDrink ? 'whole' : null);
      setMilk(favMilk && off.milks.includes(favMilk) ? MILKS.find((m) => !off.milks.includes(m.id))?.id ?? favMilk : favMilk);
      setSyrups((fav.syrups || []).filter((x) => !off.syrups.includes(x)));
      setSweetness(fav.sweetness || 'normal');
      setExtras((fav.extras || []).filter(x=>!drip||x!=='extra_shot'));
    }
    setNotes(fav.notes || '');
    if (fav.customer) setName(fav.customer);
  };

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, id: string) => {
    setArr(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const aheadOn = !isCocktail && !!mornings?.on && !!morning;
  const choices = aheadOn ? slots(morning!, { drink: drinkName, temp }, mornings!) : [];
  const easyFrom = aheadOn ? earliestWant(morning!, { drink: drinkName, temp }, mornings!) : 0;
  const forMorning = aheadOn && when === 'morning' && wantAt != null;
  const tooSoon = forMorning && wantAt! < Date.now() + 15 * 60_000;
  const pickMorning = () => {
    setWhen('morning');
    if (wantAt != null || !morning) return;
    // The time she picked last, else the first one that doesn't get him up early
    let last: number | null = null;
    try {
      const saved = localStorage.getItem(AHEAD_TIME_KEY);
      if (saved && /^\d\d:\d\d$/.test(saved)) last = homeTime(morning.ymd, saved);
    } catch {}
    setWantAt(last ?? choices.find((c) => !c.early)?.at ?? null);
  };

  const handleSubmit = async () => {
    if (!drink || lostPair || tooSoon) return;
    setSubmitting(true);
    const payload = isCocktail
      ? {
          category: 'bar' as const,
          drink: drink.name,
          strength,
          quantity,
          spirit: isHighball ? spirit : null,
          notes,
          customer: name.trim() || 'Dez',
          saveAsFav,
        }
      : {
          category: 'cafe' as const,
          drink: drink.name,
          temp,
          milk,
          syrups,
          sweetness,
          extras,
          notes,
          customer: name.trim() || 'Dez',
          saveAsFav,
        };
    try {
      if (name.trim()) localStorage.setItem(NAME_KEY, name.trim());
    } catch {}
    const pushEndpoint = await currentEndpoint();
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, pushEndpoint, ...(forMorning ? { wantAt: new Date(wantAt!).toISOString() } : {}) }),
    });
    const data = await res.json();
    if (data.order) {
      if (data.order.status === 'scheduled') {
        // So the menu can lead back to it, and next time starts from this time
        try {
          localStorage.setItem(AHEAD_ORDER_KEY, String(data.order.id));
          localStorage.setItem(AHEAD_TIME_KEY, hhmmOf(wantAt!));
        } catch {}
      }
      router.push(`/confirm/${data.order.id}${fromBar ? '?from=bar' : ''}`);
    } else {
      setSubmitting(false);
      alert('Something went wrong placing the order');
    }
  };

  if (!drink) {
    return (
      <div style={{ padding: '40px', color: palette.cream, background: palette.bg, minHeight: '100vh' }}>
        <p>Drink not found.</p>
        <button onClick={() => router.push(backUrl)}>← back</button>
      </div>
    );
  }

  return (
    <div className="orderForm"
      style={{
        minHeight: '100dvh',
        background: palette.bg,
        color: palette.cream,
        fontFamily: "'Manrope', system-ui, sans-serif",
        width: '100%',
      }}
    >
      <div
        style={{
          containerType:'inline-size',boxSizing:'border-box',
          padding: 'max(20px,env(safe-area-inset-top)) 20px calc(150px + env(safe-area-inset-bottom))',
          maxWidth: '480px',
          margin: '0 auto',
        }}
      >
      <button onClick={() => router.push(backUrl)} style={backBtn(palette)}>
        ← back
      </button>

      <div className="drinkTitle"><div>
        <p style={{...miniLabel(palette),margin:0}}>customizing</p>
        <h2
          style={{
            fontFamily: "'Fraunces', serif",
            fontWeight: 300,
            fontSize: '38px',
            margin: '4px 0 0',
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          {drink.name.toLowerCase()}
        </h2>
        <p
          style={{
            color: palette.brass,
            fontSize: '13px',
            margin: '6px 0 0',
            fontStyle: 'italic',
            opacity: 0.8,
          }}
        >
          {drink.note}
        </p></div><Art name={drinkName} color={palette.brass}/>
      </div>

      {matchingFavorites.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          {matchingFavorites.map((fav) => (
            <UsualButton
              key={fav.id}
              fav={fav}
              whose={matchingFavorites.length > 1}
              palette={palette}
              onApply={() => applyFavorite(fav)}
              onRemove={() => removeFavorite(fav)}
            />
          ))}
        </div>
      )}

      <Section label="name" palette={palette}>
        <input
          type="text"
          aria-label="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Dez"
          style={{
            width: '100%',
            boxSizing: 'border-box',
            color: palette.cream,
            fontFamily: "'Manrope', sans-serif",
            fontSize: '16px',
            background: 'transparent',
            border: `1px solid ${palette.brass}55`,
            borderRadius: '10px',
            padding: '10px 14px',
          }}
        />
      </Section>

      {!isCocktail && (
        <>
          {!drip&&<Section label="temperature" palette={palette}>
            <div style={{ display: 'flex', flexWrap:'wrap', gap: '8px' }}>
              {(['hot', 'iced'] as const).map((t) => (
                <Pill key={t} active={temp === t} onClick={() => setTemp(t)} palette={palette}>
                  {t}
                </Pill>
              ))}
            </div>
          </Section>}

          {isMilkDrink && (
            <Section label="milk" palette={palette}>
              <div style={{ display: 'flex', flexWrap:'wrap', gap: '8px' }}>
                {MILKS.map((m) => (
                  <Pill
                    key={m.id}
                    active={milk === m.id}
                    onClick={() => setMilk(m.id)}
                    palette={palette}
                    off={off.milks.includes(m.id)}
                  >
                    {m.label}
                  </Pill>
                ))}
              </div>
            </Section>
          )}

          <Section label="syrups" palette={palette}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {SYRUPS.map((s) => (
                <Pill
                  key={s.id}
                  active={syrups.includes(s.id)}
                  onClick={() => toggleArr(syrups, setSyrups, s.id)}
                  palette={palette}
                  off={off.syrups.includes(s.id)}
                >
                  {s.label}
                  {!off.syrups.includes(s.id) && 'seasonal' in s && s.seasonal && (
                    <span
                      style={{
                        fontSize: '9px',
                        marginLeft: '6px',
                        color: palette.accent,
                        letterSpacing: '0.1em',
                      }}
                    >
                      ◆ SEASONAL
                    </span>
                  )}
                </Pill>
              ))}
            </div>
            {syrups.length > 0 && (
              <div style={{ marginTop: '12px' }}>
                <p style={{ ...miniLabel(palette), fontSize: '9px', marginBottom: '8px' }}>sweetness</p>
                <div style={{ display: 'flex', flexWrap:'wrap', gap: '8px' }}>
                  {SWEETNESS_LEVELS.map((s) => (
                    <Pill
                      key={s.id}
                      active={sweetness === s.id}
                      onClick={() => setSweetness(s.id)}
                      palette={palette}
                    >
                      <span>{s.label}</span>
                      <span style={{ fontSize: '9px', marginLeft: '6px', opacity: 0.7 }}>
                        {s.pumps}
                      </span>
                    </Pill>
                  ))}
                </div>
              </div>
            )}
          </Section>

          <Section label="extras" palette={palette}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {EXTRAS.filter(e=>!drip||e.id!=='extra_shot').map((e) => (
                <Pill
                  key={e.id}
                  active={extras.includes(e.id)}
                  onClick={() => toggleArr(extras, setExtras, e.id)}
                  palette={palette}
                >
                  {e.label}
                </Pill>
              ))}
            </div>
          </Section>
        </>
      )}

      {isCocktail && (
        <>
          {isHighball && (
            <Section label="spirit and citrus" palette={palette}>
              {pairMessage && <p role="status">{pairMessage}</p>}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {spirits.map((s) => (
                  <Pill
                    key={s.id}
                    active={spirit === s.id}
                    onClick={() => setSpirit(s.id)}
                    palette={palette}
                  >
                    {s.label} + {s.citrus}
                  </Pill>
                ))}
              </div>
            </Section>
          )}

          <Section label="strength" palette={palette}>
            <div style={{ display: 'flex', flexWrap:'wrap', gap: '8px' }}>
              {STRENGTH_LEVELS.map((s) => (
                <Pill
                  key={s.id}
                  active={strength === s.id}
                  onClick={() => setStrength(s.id as 'light' | 'standard' | 'strong')}
                  palette={palette}
                >
                  <span>{s.label}</span>
                  <span style={{ fontSize: '9px', marginLeft: '6px', opacity: 0.7 }}>
                    {s.note}
                  </span>
                </Pill>
              ))}
            </div>
          </Section>

          <Section label="quantity" palette={palette}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                style={{
                  width: '40px',
                  height: '40px',
                  background: 'transparent',
                  border: `1px solid ${palette.brass}66`,
                  borderRadius: '10px',
                  color: palette.cream,
                  fontSize: '20px',
                  fontFamily: "'Geist Mono', monospace",
                  cursor: quantity <= 1 ? 'default' : 'pointer',
                  opacity: quantity <= 1 ? 0.4 : 1,
                }}
              >
                −
              </button>
              <span
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontSize: '28px',
                  fontWeight: 300,
                  color: palette.cream,
                  minWidth: '32px',
                  textAlign: 'center',
                }}
              >
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => Math.min(4, q + 1))}
                disabled={quantity >= 4}
                style={{
                  width: '40px',
                  height: '40px',
                  background: 'transparent',
                  border: `1px solid ${palette.brass}66`,
                  borderRadius: '10px',
                  color: palette.cream,
                  fontSize: '20px',
                  fontFamily: "'Geist Mono', monospace",
                  cursor: quantity >= 4 ? 'default' : 'pointer',
                  opacity: quantity >= 4 ? 0.4 : 1,
                }}
              >
                +
              </button>
              {quantity > 1 && (
                <span
                  style={{
                    fontSize: '12px',
                    color: palette.brass,
                    fontStyle: 'italic',
                    marginLeft: '8px',
                  }}
                >
                  {quantity} drinks
                </span>
              )}
            </div>
          </Section>
        </>
      )}

      <Section label="notes" palette={palette}>
        <textarea
          aria-label="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={drip?'a splash of milk':placeholders[phIndex]}
          style={{
            width: '100%',
            minHeight: '60px',
            background: 'transparent',
            border: `1px solid ${palette.brass}55`,
            borderRadius: '10px',
            padding: '10px 14px',
            color: palette.cream,
            fontFamily: "'Manrope', sans-serif",
            fontSize: '16px',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
      </Section>

      {aheadOn && (
        <>
          <Section label="when" palette={palette}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Pill active={when === 'now'} onClick={() => setWhen('now')} palette={palette}>now</Pill>
              <Pill active={when === 'morning'} onClick={pickMorning} palette={palette}>{morning!.long.toLowerCase()} morning</Pill>
            </div>
          </Section>
          {when === 'morning' && (
            <Section label="ready at" palette={palette}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                {choices.map((c) => (
                  <Pill key={c.at} active={wantAt === c.at} onClick={() => setWantAt(c.at)} palette={palette}>
                    <span style={{ fontVariantNumeric: 'tabular-nums', opacity: c.early && wantAt !== c.at ? 0.55 : 1 }}>{fmtClock(c.at)}</span>
                  </Pill>
                ))}
                <input
                  type="time"
                  aria-label="another time"
                  value={wantAt != null ? hhmmOf(wantAt) : ''}
                  onChange={(e) => { if (e.target.value) setWantAt(homeTime(morning!.ymd, e.target.value)); }}
                  style={{
                    background: wantAt != null && !choices.some((c) => c.at === wantAt) ? palette.cream : 'transparent',
                    color: wantAt != null && !choices.some((c) => c.at === wantAt) ? palette.bg : palette.cream,
                    border: `1px solid ${palette.brass}66`, borderRadius: '20px', padding: '7px 12px', minHeight: '36px',
                    fontFamily: "'Manrope', sans-serif", fontSize: '13px', colorScheme: 'dark',
                  }}
                />
              </div>
              <p style={{ margin: '10px 0 0', fontFamily: "'Manrope', sans-serif", fontSize: '12px', fontStyle: 'italic', color: palette.cream, opacity: 0.65, lineHeight: 1.45 }}>
                {tooSoon
                  ? 'That time has nearly passed. Pick a later one, or order it now.'
                  : wantAt != null && wantAt < easyFrom
                    ? `Before ${fmtClock(easyFrom)} ${BARISTA_NAME} has to get up early. He'll say if he can.`
                    : `${BARISTA_NAME} gets a ping now. Your screen says when he's seen it.`}
              </p>
            </Section>
          )}
        </>
      )}

      <button
        aria-pressed={saveAsFav}
        onClick={() => setSaveAsFav(!saveAsFav)}
        style={{
          width: '100%',
          padding: '12px',
          marginBottom: '16px',
          background: saveAsFav ? palette.brass + '22' : 'transparent',
          border: `1px dashed ${palette.brass}77`,
          borderRadius: '12px',
          color: palette.cream,
          fontFamily: "'Manrope', sans-serif",
          fontSize: '13px',
          cursor: 'pointer',
          textAlign: 'left',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <span
          style={{
            width: '18px',
            height: '18px',
            borderRadius: '6px',
            border: `1px solid ${palette.brass}80`,
            boxSizing: 'border-box',
            background: saveAsFav ? palette.brass : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: palette.bg,
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          {saveAsFav ? '✓' : ''}
        </span>
        save as a usual
      </button>

      <button
        onClick={handleSubmit}
        disabled={submitting || lostPair || !!tooSoon}
        style={{
          position: 'fixed',
          // stay above the iPhone home indicator in the installed PWA
          bottom: 'calc(20px + env(safe-area-inset-bottom))',
          left: '20px',
          right: '20px',
          maxWidth: '440px',
          marginLeft: 'auto',
          marginRight: 'auto',
          background: palette.cream,
          color: palette.bg,
          border: 'none',
          padding: '16px',
          fontFamily: "'Geist Mono', monospace",
          fontSize: '13px',
          letterSpacing: '0.25em',
          fontWeight: 600,
          textTransform: 'uppercase',
          borderRadius: '14px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          cursor: submitting ? 'wait' : 'pointer',
          opacity: submitting ? 0.7 : 1,
        }}
      >
        {submitting ? 'sending…' : forMorning ? `order for ${morning!.weekday.toLowerCase()} ${fmtClock(wantAt!)} →` : 'send order →'}
      </button>
      </div>
    </div>
  );
}

function Section({
  label,
  palette,
  children,
}: {
  label: string;
  palette: any;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: '26px' }}>
      <p style={miniLabel(palette)}>{label}</p>
      {children}
    </div>
  );
}

function Pill({
  active,
  onClick,
  palette,
  off,
  children,
}: {
  active: boolean;
  onClick: () => void;
  palette: any;
  off?: boolean;
  children: React.ReactNode;
}) {
  if (off) {
    return (
      <span
        aria-disabled="true"
        style={{
          border: `1px solid ${palette.brass}26`,
          color: palette.cream,
          padding: '8px 14px',
          fontFamily: "'Manrope', sans-serif",
          fontSize: '13px',
          borderRadius: '20px',
          display: 'inline-flex',
          alignItems: 'center',
          opacity: 0.45,
          cursor: 'default',
        }}
      >
        <span style={{ textDecoration: 'line-through' }}>{children}</span>
        <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '9px', letterSpacing: '0.1em', marginLeft: '6px' }}>
          back soon
        </span>
      </span>
    );
  }
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      style={{
        background: active ? palette.cream : 'transparent',
        color: active ? palette.bg : palette.cream,
        border: `1px solid ${active ? palette.cream : palette.brass + '66'}`,
        padding: '8px 14px',
        fontFamily: "'Manrope', sans-serif",
        fontSize: '13px',
        borderRadius: '20px',
        letterSpacing: '0.02em',
        cursor: 'pointer',
        transition: 'all 200ms ease',
        display: 'inline-flex',
        alignItems: 'center',
      }}
    >
      {children}
    </button>
  );
}

const NAME_KEY = 'daizu-name';

/**
 * "the usual?" Tap fills the order. Hold (600ms) asks to remove it; a tap
 * then removes it, anything else lets it be.
 */
function UsualButton({ fav, whose, palette, onApply, onRemove }: {
  fav: Favorite; whose: boolean; palette: any; onApply: () => void; onRemove: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  const detail = fav.category === 'bar'
    ? [fav.strength, fav.spirit, fav.quantity && fav.quantity > 1 ? `×${fav.quantity}` : null].filter(Boolean).join(' · ')
    : `${fav.temp}${fav.milk ? ` · ${fav.milk}` : ''}${fav.syrups?.length ? ` · ${fav.syrups.join(', ')}` : ''}`;
  return (
    <button
      onPointerDown={() => {
        held.current = false;
        timer.current = setTimeout(() => { held.current = true; setArmed(true); }, 600);
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (held.current) { held.current = false; return; }
        if (armed) { setArmed(false); onRemove(); return; }
        onApply();
      }}
      style={{
        width: '100%',
        minHeight: '44px',
        padding: '12px 14px',
        background: armed ? `${palette.accent}22` : 'transparent',
        border: `1px dashed ${armed ? palette.accent : `${palette.brass}66`}`,
        borderRadius: '14px',
        color: palette.cream,
        fontFamily: "'Manrope', sans-serif",
        fontSize: '13px',
        cursor: 'pointer',
        textAlign: 'left',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '6px',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <span>
        <span style={{ color: palette.brass, fontStyle: 'italic' }}>
          {armed ? 'remove this usual?' : whose ? `${fav.customer.toLowerCase()}'s usual?` : 'the usual?'}
        </span>
        <span style={{ marginLeft: '8px', opacity: 0.7, fontSize: '12px' }}>{detail}</span>
      </span>
      <span
        style={{
          fontFamily: "'Geist Mono', monospace",
          fontSize: '10px',
          letterSpacing: '0.15em',
          color: armed ? palette.cream : palette.brass,
          textTransform: 'uppercase',
          flexShrink: 0,
          marginLeft: '8px',
        }}
      >
        {armed ? 'tap to remove' : 'tap →'}
      </span>
    </button>
  );
}

const miniLabel = (palette: any) => ({
  fontFamily: "'Geist Mono', monospace",
  fontSize: '10px',
  letterSpacing: '0.2em',
  color: palette.brass,
  textTransform: 'uppercase' as const,
  margin: '0 0 10px',
});

const backBtn = (palette: any) => ({
  background: 'transparent',
  border: 'none',
  color: palette.brass,
  fontFamily: "'Geist Mono', monospace",
  fontSize: '11px',
  letterSpacing: '0.15em',
  padding: '8px 0',
  minHeight: '36px',
  textTransform: 'uppercase' as const,
  cursor: 'pointer',
});
