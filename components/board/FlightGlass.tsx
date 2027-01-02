'use client';
import { useLayoutEffect, useRef } from 'react';
import type { BookDrink } from '@/lib/menu';
import { FlightArt } from './flight-art';
import { bindTilt } from './flight-tilt';
import './flight-order.css';

export function FlightGlass({ drink }: { drink: BookDrink }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => bindTilt(button.current, drink.icon === 'low-cube-plane'), [drink.icon]);
  return (
    <button ref={button} type="button" className="riverglass" aria-label={`Tilt the ${drink.name} glass`}>
      <svg
        className="quay"
        viewBox="0 0 430 115"
        fill="none"
        aria-hidden="true"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          opacity=".62"
          d="M2 83h130m166 0h130M12 76V57h16v16h6V44h10V33h6V20h17v13h7v23h8v9h14V47h16v28h9m198 0V51h10V34h17v24h11l5-32h19l6 48h8V59h10v-6h10v23M53 20V7m11 13V7m301 19V13m13 13V13"
        />
        <path
          opacity=".52"
          d="M54 29v25m11-16v20m37 0v8m234-20v14m29-27 14 13h-17l18 14h-20l19-14m-17 0 16-13"
        />
        <path d="M4 79H142M16 79Q69 45 122 79M26 73l9 6 9-12 9 12 9-17 12 17 10-15 10 15 8-10 8 10 6-4m175 4h135M302 79q53-34 106 0m-96-5 8 5 9-12 10 12 11-17 10 17 10-15 9 15 9-10 9 10 5-4" />
        <g className="wake" opacity=".72">
          <path d="M22 90h40m25 0h12m-58 6h40m27 0h21m-66 6h21m19 0h11m203-12h12m22 0h40m-85 6h21m23 0h30m-60 6h21m32 0h16" />
        </g>
      </svg>
      <svg className="skiff" viewBox="0 0 30 22" fill="currentColor" aria-hidden="true">
        <path d="M0 4 30 1 9 21l1-8 14-9L8 11Z" />
      </svg>
      <FlightArt drink={drink} />
    </button>
  );
}
