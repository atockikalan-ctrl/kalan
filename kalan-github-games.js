(() => {
  const sources = {
    cool: { name: "Cool2Fun", url: "https://cool2fun.github.io/", note: "A browser-game portal with classic Flash games preserved through Ruffle and modern HTML5 games." },
    hub: { name: "Games Hub", url: "https://sausi-7.github.io/games/", note: "A 140+ game browser launcher. Choose the title from its in-page game selector." },
    directory: { name: "Games on GitHub", url: "https://gamearians.github.io/games/", note: "An open-source game directory. Some entries are projects or downloads rather than instant browser games." },
    library: { name: "Game Library", url: "https://juw12.github.io/projects/gamelib/", note: "A searchable collection of 334 offline browser games." }
  };
  const games = [
    ["Among Us","cool","Arcade"],["Vex 6","cool","Platformer"],["Vex 5","cool","Platformer"],["Vex 4","cool","Platformer"],["Happy Wheels","cool","Action"],["Tank Trouble","cool","Action"],["Raze 3","cool","Action"],["Kingdom Rush","cool","Strategy"],["Plants vs. Zombies","cool","Strategy"],["Learn to Fly 3","cool","Arcade"],["Papa's Freezeria","cool","Simulation"],["Duck Life 4","cool","Adventure"],
    ["Pac-Man","hub","Arcade"],["Cut the Rope","hub","Puzzle"],["Flappy Bird","hub","Arcade"],["Tetris","hub","Puzzle"],["Doodle Jump","hub","Platformer"],["Crossy Road","hub","Arcade"],["Snake","hub","Arcade"],["2048","hub","Puzzle"],["Chess","hub","Strategy"],["Car Race","hub","Racing"],["Stack Tower","hub","Arcade"],["Wordlee","hub","Puzzle"],
    ["OpenLara","directory","Adventure"],["BananaBread","directory","Shooter"],["QuakeJS","directory","Shooter"],["Super Mario Bros","directory","Platformer"],["Marble Blast Web","directory","Racing"],["A Dark Room","directory","Adventure"],["Emberwind","directory","Platformer"],["0hh1","directory","Puzzle"],["Lichess","directory","Strategy"],["Command & Conquer clone","directory","Strategy"],
    ["Iron Fist Arena","library","Fighting"],["Ninja Arena","library","Fighting"],["Kaiju Rampage","library","Action"],["Samurai Slash","library","Action"],["Neon Asphalt Racing","library","Racing"],["Turbo Kart GP","library","Racing"],["Terra Sandbox","library","Sandbox"],["Space Explorer","library","Sandbox"],["Zombie Survival","library","Survival"],["Shadow Ninja","library","Action"],["Dungeon Crawl","library","Adventure"],["Boss Rush","library","Action"],["Dragon Haven","library","Strategy"],["Empire Builder","library","Strategy"],["Rooftop Run","library","Platformer"],["Dino Run","library","Arcade"]
  ];
  const root = document.getElementById("page-github-games");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  const style = document.createElement("style");
  style.textContent = `
    #page-github-games .gg-toolbar{display:flex;gap:9px;flex-wrap:wrap;margin:16px 0}
    #page-github-games .gg-toolbar input,#page-github-games .gg-toolbar select{min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--text);padding:10px 12px}
    #page-github-games .gg-toolbar input{flex:1;min-width:190px}
    #page-github-games .gg-count{font-size:11px;color:var(--muted);margin:0 0 13px}
    #page-github-games .gg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:12px}
    #page-github-games .gg-card{position:relative;display:flex;flex-direction:column;align-items:flex-start;text-align:left;min-width:0;padding:13px;border:1px solid var(--line);border-radius:13px;background:var(--panel);color:var(--text);cursor:pointer;transition:.15s}
    #page-github-games .gg-card:hover{transform:translateY(-2px);border-color:#b9787b}
    #page-github-games .gg-icon{width:100%;height:76px;display:grid;place-items:center;border-radius:9px;background:linear-gradient(135deg,#f0dedb,#e6c7c2);font-size:30px;margin-bottom:10px}
    #page-github-games .gg-card b{font-size:12px;line-height:1.35}
    #page-github-games .gg-card small{font-size:9px;color:var(--muted);margin-top:5px}
    #page-github-games .gg-fav{position:absolute;right:18px;top:18px;border:0;border-radius:50%;width:25px;height:25px;background:#fffdfb;color:#98545e;font-size:15px;cursor:pointer}
    #page-github-games .gg-player{margin-top:20px;background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden}
    #page-github-games .gg-player-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:13px 15px;border-bottom:1px solid var(--line)}
    #page-github-games .gg-player-head h2{font-size:16px;margin:0 0 4px}
    #page-github-games .gg-player-actions{display:flex;gap:7px;flex-wrap:wrap}
    #page-github-games .gg-player-actions button,#page-github-games .gg-player-actions a{border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:8px;padding:8px 10px;font-size:10px;text-decoration:none}
    #page-github-games .gg-frame{height:min(75vh,760px);min-height:440px;background:#151515}
    #page-github-games .gg-frame iframe{width:100%;height:100%;border:0;background:#fff}
    #page-github-games .gg-note{padding:11px 14px;margin:0;color:var(--muted);font-size:10px;line-height:1.55}
    @media(max-width:600px){#page-github-games .gg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#page-github-games .gg-frame{min-height:360px}}
  `;
  document.head.appendChild(style);
  const grid = root.querySelector("#gg-grid");
  const search = root.querySelector("#gg-search");
  const category = root.querySelector("#gg-category");
  const count = root.querySelector("#gg-count");
  const player = root.querySelector("#gg-player");
  const frame = root.querySelector("#gg-frame");
  const title = root.querySelector("#gg-player-title");
  const note = root.querySelector("#gg-player-note");
  const open = root.querySelector("#gg-open-direct");
  const favOnly = root.querySelector("#gg-favorites");
  let favorites = [];
  try { favorites = JSON.parse(localStorage.getItem("kalanGithubGameFavorites") || "[]"); } catch (_) {}
  let current = null;
  const icons = {Arcade:"🕹️",Platformer:"🏃",Action:"⚔️",Strategy:"♟️",Puzzle:"🧩",Adventure:"🗺️",Simulation:"🏡",Racing:"🏎️",Shooter:"🎯",Fighting:"🥊",Sandbox:"🌍",Survival:"🧟"};
  const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function render(){
    const q=search.value.trim().toLowerCase(),cat=category.value;
    const rows=games.filter(g=>(cat==="All"||g[2]===cat)&&(!favOnly.checked||favorites.includes(g[0]))&&(!q||(g[0]+" "+sources[g[1]].name+" "+g[2]).toLowerCase().includes(q)));
    count.textContent=rows.length+" games listed · 4 GitHub Pages collections";
    grid.innerHTML=rows.map(g=>'<button class="gg-card" data-gg-game="'+esc(g[0])+'" data-gg-source="'+g[1]+'"><span class="gg-icon">'+(icons[g[2]]||"🎮")+'</span><b>'+esc(g[0])+'</b><small>'+esc(sources[g[1]].name)+' · '+esc(g[2])+'</small><span class="gg-fav" data-gg-fav="'+esc(g[0])+'" title="Favorite">'+(favorites.includes(g[0])?"♥":"＋")+'</span></button>').join("")||'<div class="empty">No games match those filters.</div>';
  }
  function launch(gameName,sourceKey){
    const source=sources[sourceKey];current=source;
    title.textContent=gameName+" · "+source.name;
    note.textContent=source.note+" The provider's collection is shown inside this player; select the named game there. If the provider blocks embedding, use Open directly.";
    frame.src=source.url;
    open.href=source.url;
    player.hidden=false;
    player.scrollIntoView({behavior:"smooth",block:"start"});
  }
  grid.addEventListener("click",e=>{
    const fav=e.target.closest("[data-gg-fav]");
    if(fav){e.stopPropagation();const name=fav.dataset.ggFav;favorites=favorites.includes(name)?favorites.filter(x=>x!==name):[...favorites,name];try{localStorage.setItem("kalanGithubGameFavorites",JSON.stringify(favorites));}catch(_){}render();return;}
    const card=e.target.closest("[data-gg-game]");if(card)launch(card.dataset.ggGame,card.dataset.ggSource);
  });
  search.addEventListener("input",render);category.addEventListener("change",render);favOnly.addEventListener("change",render);
  root.querySelector("#gg-back").addEventListener("click",()=>{frame.removeAttribute("src");player.hidden=true;});
  root.querySelector("#gg-fullscreen").addEventListener("click",()=>{const el=player.querySelector(".gg-frame");if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});});
  render();
})();