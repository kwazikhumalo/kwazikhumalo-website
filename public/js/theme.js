/* KHUMALO — apply the saved dark/light choice before the page paints. */
try{var t=localStorage.getItem("kh.theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}
