/* KHUMALO — runs before the page paints:
   1. applies the saved Light / Dark / System choice (default Light) before first paint;
   2. when the site is opened as the installed Khumalo app, switches on the app layout (bottom tab bar)
      and shows the welcome screen once per launch. */
(function(){var d=document.documentElement,m=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null,pref="light";
try{var t=localStorage.getItem("kh.theme");if(t==="auto")t="system";if(t==="light"||t==="dark"||t==="system")pref=t}catch(e){}
function apply(){var r=pref==="system"?(m&&m.matches?"dark":"light"):pref;d.setAttribute("data-theme",r);d.setAttribute("data-pref",pref);
var mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.setAttribute("content",r==="dark"?"#172536":"#F5F0E6")}
window.KHTheme={get:function(){return pref},set:function(v){pref=v;try{localStorage.setItem("kh.theme",v)}catch(e){}apply()}};
if(m&&m.addEventListener)m.addEventListener("change",function(){if(pref==="system")apply()});apply()})();
try{
  var app=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true||/[?&]splash=1/.test(location.search);
  if(/[?&]app=1/.test(location.search))sessionStorage.setItem("kh.app","1");
  if(app||sessionStorage.getItem("kh.app"))document.documentElement.classList.add("is-app");
  /* a page opened with the app's Back button slides in from the left */
  if(sessionStorage.getItem("kh.navback")){sessionStorage.removeItem("kh.navback");document.documentElement.classList.add("nav-back");setTimeout(function(){document.documentElement.classList.remove("nav-back")},900);}
  if(app&&!sessionStorage.getItem("kh.launched")){sessionStorage.setItem("kh.launched","1");document.documentElement.classList.add("app-launch");}
}catch(e){}
