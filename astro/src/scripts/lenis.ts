/* Lenis on window, as its CDN script did: main.js looks for window.Lenis and leaves the scroll native if it is missing */
import Lenis from 'lenis';

Object.assign(window, { Lenis });
