/** Runs before paint: hides the classic page while the game boots so it doesn't flash. Falls back after 6 s. */
export const gameBootScript = [
  "(function(){try{",
  "var q=location.search,h=location.hash;",
  "if(location.pathname!=='/'||/classic/.test(q)||(h&&h!=='#home'))return;",
  "if(matchMedia('(prefers-reduced-motion: reduce)').matches&&!/play/.test(q))return;",
  "if(sessionStorage.getItem('island:classic')==='1'&&!/play/.test(q))return;",
  "var d=document.documentElement;d.classList.add('island-pending');",
  "setTimeout(function(){d.classList.remove('island-pending')},6000);",
  "}catch(e){}})();",
].join("")
