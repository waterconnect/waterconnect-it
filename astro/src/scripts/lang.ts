/* the language link opens the other page without the entrance: a flag for this tab, read and cleared by the head's
   script on the next load. Only for a plain click (or Enter): with a modifier the page opens elsewhere, and the flag
   would stay behind in this tab */
document.querySelector<HTMLAnchorElement>('.lang-toggle')?.addEventListener('click', e => {
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  try { sessionStorage.setItem('wc-skip-intro', '1'); } catch {}
});
