// Shared by the opening board and the smaller split-flap signs.
export const FLAP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ·.&'$";
export const FLAP_INTERVAL = 55;
export const flapDelay = (start: number, column: number) => start + column * 35;
export const flapCycles = () => 6 + Math.floor(Math.random() * 4);
export const randomFlap = () => FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)];
