/* KHUMALO — runs before the page paints:
   1. applies the saved dark/light choice;
   2. when the site is opened as the installed Khumalo app, switches on the app layout (bottom tab bar)
      and shows the welcome screen once per launch. */
try{var t=localStorage.getItem("kh.theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}
try{
  var app=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true||/[?&]splash=1/.test(location.search);
  if(/[?&]app=1/.test(location.search))sessionStorage.setItem("kh.app","1");
  if(app||sessionStorage.getItem("kh.app"))document.documentElement.classList.add("is-app");
  /* a page opened with the app's Back button slides in from the left */
  if(sessionStorage.getItem("kh.navback")){sessionStorage.removeItem("kh.navback");document.documentElement.classList.add("nav-back");setTimeout(function(){document.documentElement.classList.remove("nav-back")},900);}
  if(app&&!sessionStorage.getItem("kh.launched")){sessionStorage.setItem("kh.launched","1");document.documentElement.classList.add("app-launch");}
}catch(e){}
