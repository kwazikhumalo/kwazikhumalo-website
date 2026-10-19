/* KHUMALO — runs before the page paints:
   1. applies the saved dark/light choice;
   2. when the site is opened as the installed Khumalo app, shows the welcome screen once per launch. */
try{var t=localStorage.getItem("kh.theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}
try{
  var app=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true||/[?&]splash=1/.test(location.search);
  if(app&&!sessionStorage.getItem("kh.launched")){sessionStorage.setItem("kh.launched","1");document.documentElement.classList.add("app-launch");}
}catch(e){}
