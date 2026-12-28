/* GSAP on window, as its CDN script did: the page's scripts look for window.gsap and do without it if it is missing */
import { gsap } from 'gsap';

Object.assign(window, { gsap });
