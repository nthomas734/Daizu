'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { COLORS, Order, phraseLine } from '@/lib/menu';
import { FlapRow } from '@/components/SplitFlap';
import { enablePush, getPushStatus, type PushStatus } from '@/lib/push';
import { AheadConfirm } from '@/components/AheadConfirm';

import { readStep } from './board/return';
import { Art } from './GlassIcon';
export function Confirmation({
  id,
  guest = false,
  onReturn,
}: {
  id: string;
  guest?: boolean;
  onReturn?: (cancelled: boolean) => void;
}) {
  const endpoint = guest ? '/api/guest?id=' + id : '/api/orders/' + id;
  const router = useRouter();
  const fromBar =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('from') === 'bar' : false;
  const kiosk = !guest && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('kiosk') === '1';

  const [order, setOrder] = useState<Order | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [showReturn, setShowReturn] = useState(false);
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!guest) getPushStatus().then(setPushStatus);
  }, [guest]);

  // First order on a new phone: opt in right here, and attach this order
  const turnOnReadyPings = async () => {
    setPushBusy(true);
    try {
      // Attaches this order too, and sends one test ping so she sees it work
      await enablePush('customer', Number(id), true);
    } catch {}
    setPushStatus(await getPushStatus());
    setPushBusy(false);
  };

  const isCocktail = order?.category === 'bar';
  const backUrl = kiosk ? '/bar' : fromBar || isCocktail ? '/?mode=bar' : '/?mode=cafe';
  const step = guest ? null : readStep(id);
  const pour = order?.special && order.special.kind !== 'recipe' ? order.special : null;
  const palette =
    order?.special?.kind === 'recipe' && step && !step.directWine
      ? { ...COLORS[order.special.side], bg: isCocktail ? '#421821' : '#10241d' }
      : isCocktail || guest || (!order && fromBar)
        ? COLORS.bar
        : COLORS.cafe;
  function goBack(cancelled = false) {
    if (onReturn) return onReturn(cancelled);
    router.replace(step ? backUrl + (kiosk ? '?' : '&') + 'resume=' + id : backUrl);
  }

  // Build STATUSES with contextual brewing/mixing label
  const STATUSES: { id: Order['status']; label: string }[] = [
    { id: 'received', label: 'received' },
    { id: 'brewing', label: pour ? 'pouring' : isCocktail ? 'mixing' : 'brewing' },
    { id: 'ready', label: 'ready' },
  ];

  // Poll for status updates every 3 seconds
  useEffect(() => {
    let stop = false;
    const fetchOrder = async () => {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (res.status === 404) {
          if (!stop) setGone(true);
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (!stop && data.order) {
          setOrder(data.order);
          setSecondsLeft((prev) =>
            Math.min(
              prev,
              Math.max(0, Math.ceil(5 - (Date.now() - Date.parse(data.order.created_at)) / 1000)),
            ),
          );
        }
      } catch {}
    };
    fetchOrder();
    const t = setInterval(fetchOrder, 3000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [endpoint, guest]);

  // 5-second cancel countdown — only available while order is "received"
  // (not for an order placed ahead: its changes were made while it waited)
  const canCancel = order?.status === 'received' && !order.want_at && secondsLeft > 0;
  useEffect(() => {
    if (!canCancel) return;
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [canCancel]);

  // Show the "back to menu" flapboard once the cancel window closes
  useEffect(() => {
    if (
      (secondsLeft === 0 || order?.want_at || order?.status === 'brewing' || order?.status === 'ready') &&
      order
    )
      setShowReturn(true);
  }, [secondsLeft, order]);

  const cancel = async () => {
    const r = await fetch(guest ? endpoint : endpoint + '?by=customer', { method: 'DELETE' });
    if (r.ok) goBack(true);
    else setSecondsLeft(0);
  };

  // Long-press the board (350ms) to jump straight to the barista hub
  const [boardPressing, setBoardPressing] = useState(false);
  const boardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startBoardPress = () => {
    if (guest) return;
    setBoardPressing(true);
    boardTimer.current = setTimeout(() => {
      setBoardPressing(false);
      router.push(kiosk ? '/barista?from=bar&kiosk=1' : fromBar || isCocktail ? '/barista?from=bar' : '/barista');
    }, 350);
  };
  const cancelBoardPress = () => {
    if (boardTimer.current) clearTimeout(boardTimer.current);
    boardTimer.current = null;
    setBoardPressing(false);
  };

  if (gone || order?.missing) {
    return (
      <div
        style={{
          ...wrap,
          flexDirection: 'column',
          gap: '28px',
          textAlign: 'center',
          background: palette.bg,
          color: palette.cream,
        }}
      >
        {order?.missing ? (
          <div>
            <p style={{ margin: 0, fontFamily: "'Fraunces',serif", fontWeight: 300, fontSize: 26 }}>
              we&apos;re out of {order.missing}.
            </p>
            <p style={{ margin: '10px 0 0', fontSize: 14, opacity: 0.8, lineHeight: 1.6 }}>
              The {order.drink.toLowerCase()} can&apos;t be made right now.
              <br />
              It is off the menu until there is more.
            </p>
          </div>
        ) : (
          <p style={{ margin: 0, fontFamily: "'Manrope', sans-serif", fontSize: '15px', opacity: 0.85 }}>
            the bartender closed this one.
          </p>
        )}
        <button
          onClick={() => goBack()}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          aria-label="back to menu"
        >
          <div
            style={{
              background: palette.board,
              padding: '16px 14px',
              borderRadius: '6px',
              border: `1px solid ${palette.brass}33`,
              boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
            }}
          >
            <FlapRow
              text="BACK TO MENU"
              width={12}
              startDelay={0}
              palette={palette}
              jp={false}
              refreshKey={1}
            />
          </div>
        </button>
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ ...wrap, background: palette.bg, color: palette.cream }}>
        <p style={{ fontFamily: "'Geist Mono', monospace", fontSize: '11px', opacity: 0.7 }}>
          loading order…
        </p>
      </div>
    );
  }

  // Placed for the morning and still waiting (or he said he can't): its own screen
  if (order.want_at && (order.status === 'scheduled' || order.status === 'cancelled')) {
    return <AheadConfirm order={order} palette={palette} backUrl={backUrl} onOrder={setOrder} />;
  }

  const currentIdx = STATUSES.findIndex((s) => s.id === order.status);
  const isReady = order.status === 'ready';

  return (
    <div
      style={{
        minHeight: '100vh',
        background: palette.bg,
        color: palette.cream,
        width: '100%',
      }}
    >
      <div
        style={{
          minHeight: '100vh',
          padding: 'max(clamp(14px, 4vh, 40px),env(safe-area-inset-top)) 20px max(clamp(14px, 4vh, 40px),env(safe-area-inset-bottom))',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 'clamp(12px, 12vh - 56px, 32px)',
          maxWidth: '480px',
          margin: '0 auto',
        }}
      >
        {/* Waiting animation — loops until order is ready */}
        {!isReady && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Art
              color="#c8a97e"
              name={
                pour?.kind || (order.drink === 'DRIP COFFEE' ? 'DRIP COFFEE' : isCocktail ? 'shaker' : 'pour')
              }
            />
          </div>
        )}

        <div
          onPointerDown={startBoardPress}
          onPointerUp={cancelBoardPress}
          onPointerLeave={cancelBoardPress}
          onPointerCancel={cancelBoardPress}
          style={{
            background: palette.board,
            padding: '20px 16px',
            borderRadius: '6px',
            border: `1px solid ${palette.brass}33`,
            boxShadow: 'inset 0 0 30px rgba(0,0,0,0.6)',
            opacity: boardPressing ? 0.7 : 1,
            transition: 'opacity 150ms ease',
            cursor: 'default',
            WebkitUserSelect: 'none',
            userSelect: 'none',
            WebkitTouchCallout: 'none',
            touchAction: 'manipulation',
          }}
        >
          <FlapRow
            text={isReady ? '   READY!   ' : '  ORDER IN  '}
            width={12}
            palette={palette}
            refreshKey={isReady ? 1 : 0}
          />
        </div>

        <div>
          <p
            style={{
              fontFamily: "'Noto Serif JP', serif",
              fontSize: isReady ? '36px' : '44px',
              color: palette.cream,
              margin: 0,
              fontWeight: 300,
            }}
          >
            {isReady ? order.ready_phrase_jp || 'おまたせしました' : isCocktail ? '乾杯' : 'ありがとう'}
          </p>
          <p
            style={{
              fontFamily: "'Geist Mono', monospace",
              fontSize: '10px',
              letterSpacing: '0.3em',
              color: palette.brass,
              textTransform: 'uppercase',
              margin: '8px 0 0',
            }}
          >
            {isReady
              ? phraseLine(order.ready_phrase_jp, order.ready_phrase_en)
              : isCocktail
                ? 'kanpai · cheers'
                : 'arigatō · thank you'}
          </p>
        </div>

        {/* Status timeline */}
        <div style={{ width: '100%', maxWidth: '320px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              position: 'relative',
              marginBottom: '8px',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                right: '10px',
                height: '1px',
                background: palette.brass + '33',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                height: '1px',
                background: palette.brass,
                width: `calc(${
                  (Math.max(currentIdx, 0) / (STATUSES.length - 1)) * 100
                }% - ${(Math.max(currentIdx, 0) / (STATUSES.length - 1)) * 20}px)`,
                transition: 'width 600ms ease',
              }}
            />
            {STATUSES.map((s, i) => {
              const reached = i <= currentIdx;
              const current = i === currentIdx;
              return (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    position: 'relative',
                    zIndex: 1,
                    flex: '0 0 auto',
                  }}
                >
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      background: reached ? palette.brass : palette.bg,
                      border: `2px solid ${reached ? palette.brass : palette.brass + '55'}`,
                      boxShadow: current ? `0 0 0 4px ${palette.brass}33` : 'none',
                      transition: 'all 400ms ease',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '10px',
                      marginTop: '8px',
                      fontFamily: "'Geist Mono', monospace",
                      letterSpacing: '0.15em',
                      textTransform: 'uppercase',
                      color: reached ? palette.cream : palette.cream + '66',
                      fontWeight: current ? 600 : 400,
                    }}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            fontFamily: "'Manrope', sans-serif",
            fontSize: '14px',
            lineHeight: 1.7,
            opacity: 0.8,
          }}
        >
          <p style={{ margin: 0 }}>
            {isCocktail ? (
              <>
                {order.quantity && order.quantity > 1
                  ? `${order.quantity} `
                  : pour?.kind === 'wine'
                    ? 'one glass of '
                    : 'one '}
                <em style={{ color: palette.brass, fontStyle: 'normal' }}>
                  {pour ? order.drink : order.drink.toLowerCase()}
                  {order.quantity && order.quantity > 1 ? 's' : ''}
                </em>
                {order.strength && order.strength !== 'standard' && `, ${order.strength}`}
                {order.spirit && `, with ${order.spirit}`}
              </>
            ) : (
              <>
                one <em style={{ color: palette.brass, fontStyle: 'normal' }}>{order.drink.toLowerCase()}</em>
                , {order.temp}
              </>
            )}
          </p>
          {!isCocktail && order.syrups?.length > 0 && (
            <p style={{ margin: '4px 0 0' }}>with {order.syrups.join(', ')}</p>
          )}
        </div>

        {/* Ready ping — offer once per phone; afterwards every order pings */}
        {!isReady && guest && <p style={{ fontSize: 14, margin: 0 }}>Check here for updates</p>}
        {!isReady && pushStatus === 'off' && (
          <button
            onClick={turnOnReadyPings}
            disabled={pushBusy}
            style={{
              background: 'transparent',
              border: `1px solid ${palette.brass}66`,
              color: palette.brass,
              padding: '12px 18px',
              minHeight: '44px',
              borderRadius: '2px',
              fontFamily: "'Geist Mono', monospace",
              fontSize: '10px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              opacity: pushBusy ? 0.6 : 1,
            }}
          >
            ping me when it&apos;s ready
          </button>
        )}
        {!isReady && pushStatus === 'unsupported' && (
          <p
            style={{
              margin: 0,
              fontFamily: "'Manrope', sans-serif",
              fontSize: '12px',
              color: palette.cream,
              opacity: 0.6,
              maxWidth: '280px',
              lineHeight: 1.5,
            }}
          >
            add daizu to your home screen to get a ping when it&apos;s ready
          </p>
        )}
        {!isReady && pushStatus === 'denied' && (
          <p
            style={{
              margin: 0,
              fontFamily: "'Manrope', sans-serif",
              fontSize: '12px',
              color: palette.cream,
              opacity: 0.6,
              maxWidth: '280px',
              lineHeight: 1.5,
            }}
          >
            notifications are off for daizu in your phone&apos;s settings
          </p>
        )}
        {!isReady && (pushStatus === 'customer' || pushStatus === 'barista') && (
          <p
            style={{
              margin: 0,
              fontFamily: "'Geist Mono', monospace",
              fontSize: '9px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: palette.brass,
              opacity: 0.6,
            }}
          >
            — we&apos;ll ping you when it&apos;s ready —
          </p>
        )}

        {canCancel && (
          <button
            onClick={cancel}
            style={{
              background: palette.accent + '22',
              border: `1px solid ${palette.accent}`,
              color: palette.accent,
              padding: '10px 24px',
              borderRadius: '2px',
              fontFamily: "'Geist Mono', monospace",
              fontSize: '11px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            cancel · {secondsLeft}s
          </button>
        )}

        {/* Flapboard return button — appears after cancel window closes */}
        {showReturn && !isReady && (
          <>
            <button
              onClick={() => goBack()}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                animation: 'returnFadeIn 500ms ease both',
              }}
              aria-label="back to menu"
            >
              <div
                style={{
                  background: palette.board,
                  padding: '16px 14px',
                  borderRadius: '6px',
                  border: `1px solid ${palette.brass}33`,
                  boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
                }}
              >
                <FlapRow
                  text="BACK TO MENU"
                  width={12}
                  startDelay={0}
                  palette={palette}
                  jp={false}
                  refreshKey={1}
                />
              </div>
            </button>
            <style>{`@keyframes returnFadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          </>
        )}

        {isReady && (
          <button
            onClick={() => goBack()}
            style={{
              background: palette.cream,
              color: palette.bg,
              border: 'none',
              padding: '14px 32px',
              fontFamily: "'Geist Mono', monospace",
              fontSize: '12px',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              borderRadius: '2px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            back to menu
          </button>
        )}
      </div>
    </div>
  );
}

const wrap = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px',
};
