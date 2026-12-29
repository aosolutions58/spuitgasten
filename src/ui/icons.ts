const s = (b: string, v = '0 0 48 48') => `<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
const O = 'stroke="#1b1f4b" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
export const I = {
  heart: s(`<path d="M24 43C10 33 4 25 4 16.500A10.500 10.500 0 0 1 24 11.500 10.500 10.500 0 0 1 44 16.500C44 25 38 33 24 43z" fill="#ff3f5e" ${O}/><path d="M11 17.500a5 5 0 0 1 5-5" fill="none" stroke="#ffc2cc" stroke-width="4.500" stroke-linecap="round"/><path d="M39.500 20c-1.500 6-6 11-12 15.500" fill="none" stroke="#c81f45" stroke-width="3.500" stroke-linecap="round"/>`),
  heartL: s(`<path d="M24 43C10 33 4 25 4 16.500A10.500 10.500 0 0 1 24 11.500l-4 8 7 6-5 7z" fill="#ff3f5e" ${O}/><path d="M11 17.500a5 5 0 0 1 5-5" fill="none" stroke="#ffc2cc" stroke-width="4.500" stroke-linecap="round"/>`),
  heartR: s(`<path d="M24 43C38 33 44 25 44 16.500A10.500 10.500 0 0 0 24 11.500l-4 8 7 6-5 7z" fill="#e02a4e" ${O}/>`),
  film: s(`<rect x="5" y="10" width="38" height="28" rx="6" fill="#2f3a94" ${O}/><path d="M20 17.500v13l11-6.500z" fill="#fff"/>`),
  coin: s(`<circle cx="24" cy="24" r="19" fill="#ffc21f" ${O}/><circle cx="24" cy="24" r="12" fill="#ffe680"/><path d="M24 15c5 7 7 9 7 12a7 7 0 0 1-14 0c0-3 2-5 7-12z" fill="#f39a0b"/>`),
  crew: s(`<circle cx="24" cy="29" r="12" fill="#ffc79a" ${O}/><path d="M8 25C8 12 15 6 24 6s16 6 16 19z" fill="#f33939" ${O}/><path d="M4 25h40" ${O} stroke="#1b1f4b" stroke-width="7"/><path d="M6 25h36" stroke="#ff6a5a" stroke-width="3.5" stroke-linecap="round"/><path d="M24 9l5 4-2 6h-6l-2-6z" fill="#ffd23a"/><circle cx="19.500" cy="32" r="2" fill="#1b1f4b"/><circle cx="28.500" cy="32" r="2" fill="#1b1f4b"/>`),
  power: s(`<path d="M24 4c10 13 15 19 15 26a15 15 0 0 1-30 0C9 23 14 17 24 4z" fill="#21b8ff" ${O}/><path d="M17 29a8 8 0 0 0 7 8" fill="none" stroke="#d8f7ff" stroke-width="4.500" stroke-linecap="round"/>`),
  rate: s(`<circle cx="24" cy="26" r="17" fill="#fff" ${O}/><path d="M12 30a12.500 12.500 0 0 1 24 0" fill="none" stroke="#9adcff" stroke-width="5"/><path d="M28 15.500A12.500 12.500 0 0 1 36 30" fill="none" stroke="#2492f5" stroke-width="5"/><path d="M24 28l7-10" ${O} stroke-width="4.500"/><circle cx="24" cy="28" r="3.500" fill="#1b1f4b"/>`),
  star: s(`<path d="M24 4l6 13 14 1.800-10.300 9.700 2.700 14L24 35.600 11.600 42.500l2.700-14L4 18.800 18 17z" fill="#ffcf26" ${O}/><path d="M24 11l3.500 8 8 1" fill="none" stroke="#fff3b0" stroke-width="3" stroke-linecap="round"/>`),
  starOff: s(`<path d="M24 4l6 13 14 1.800-10.300 9.700 2.700 14L24 35.600 11.600 42.500l2.700-14L4 18.800 18 17z" fill="#46508c" ${O}/>`),
  lock: s(`<path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#1b1f4b" stroke-width="9"/><path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#dfe6f2" stroke-width="4"/><rect x="9" y="21" width="30" height="22" rx="6" fill="#aab4da" ${O}/>`),
  sound: s(`<path d="M6 18h8l10-9v30l-10-9H6z" fill="#1b1f4b" stroke="#1b1f4b" stroke-width="3" stroke-linejoin="round"/><path d="M31 17a10 10 0 0 1 0 14M36 11a18 18 0 0 1 0 26" fill="none" stroke="#1b1f4b" stroke-width="4.500" stroke-linecap="round"/>`),
  mute: s(`<path d="M6 18h8l10-9v30l-10-9H6z" fill="#1b1f4b" stroke="#1b1f4b" stroke-width="3" stroke-linejoin="round"/><path d="M32 18l12 12M44 18L32 30" stroke="#ee3b32" stroke-width="5" stroke-linecap="round"/>`),
  close: s(`<path d="M12 12l24 24M36 12L12 36" fill="none" stroke="#1b1f4b" stroke-width="8" stroke-linecap="round"/>`),
  pause: s(`<rect x="11" y="9" width="9" height="30" rx="4" fill="#1b1f4b"/><rect x="28" y="9" width="9" height="30" rx="4" fill="#1b1f4b"/>`),
  map: s(`<path d="M5 12l13-5 12 5 13-5v29l-13 5-12-5-13 5z" fill="#1b1f4b"/><path d="M18 7v29M30 12v29" stroke="#f1f5ff" stroke-width="3"/>`),
  back: s(`<path d="M30 8L14 24l16 16" fill="none" stroke="#1b1f4b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  flame: s(`<path d="M25 3c3 9 14 13 14 26a15 15 0 0 1-30 0c0-7 4-9 5-15 4 2 5 5 5 8 4-5 6-11 6-19z" fill="#ff5a26" ${O}/><path d="M24 22c1 5 7 7 7 12a7 7 0 0 1-14 0c0-5 5-6 7-12z" fill="#ffd23a"/>`),
  hand: s(`<path d="M20 45c-6-5-10-11-13-16-2-4 3-6 6-3l5 5V9a4 4 0 0 1 8 0v12l2-.5a4 4 0 0 1 5 2 4 4 0 0 1 5 2.500 4 4 0 0 1 4 4V34c0 5-2 8-4 11z" fill="#fff" ${O}/>`),
};
