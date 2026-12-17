/** Runs before paint: hides the 2D page while the museum boots, so it doesn't flash. Falls back after 6 s. */
export const museumBootScript = [
  "(function(){try{",
  "var q=location.search,h=location.hash;",
  "if(location.pathname!=='/'||/classic/.test(q)||(h&&h!=='#home'))return;",
  "if(matchMedia('(prefers-reduced-motion: reduce)').matches&&!/museum/.test(q))return;",
  "if(sessionStorage.getItem('museum:classic')==='1'&&!/museum/.test(q))return;",
  "var d=document.documentElement;d.classList.add('museum-pending');",
  "setTimeout(function(){d.classList.remove('museum-pending')},6000);",
  "}catch(e){}})();",
].join("")
