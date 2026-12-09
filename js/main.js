/* Health Management — shared site navigation */
document.addEventListener("DOMContentLoaded", function () {
  const path=window.location.pathname, page=path.split("/").pop()||"index.html", base=/\/fitness\//.test(path)?"../":"";
  const brand=document.querySelector("header .brand-name");
  if(brand){brand.textContent="Health Management";brand.removeAttribute("data-i18n");}
  const nav=document.querySelector("header nav");
  if(nav){
    nav.classList.add("site-primary-nav");nav.setAttribute("aria-label","Primary navigation");
    nav.innerHTML=`<ul>
      <li><a href="${base}index.html">Home</a></li>
      <li><a href="${base}marketplace.html">Marketplace</a></li>
      <li><a href="${base}health-services.html">Health Services</a></li>
      <li class="dropdown"><a class="site-nav-dropdown-toggle" href="${base}education.html" aria-haspopup="true" aria-expanded="false" aria-controls="education-hub-menu">Education Hub <span class="nav-caret" aria-hidden="true">▾</span></a>
        <div class="dropdown-menu education-mega-menu" id="education-hub-menu" aria-label="Education Hub">
          <a href="${base}education.html">Overview</a>
          <div class="education-menu-group">
            <a class="education-menu-heading" href="${base}education.html#healthy-kids-world">Healthy Kids World</a>
            <a class="education-menu-subitem" href="${base}education.html#hkw-food-preservation">Food Preservation &amp; Safety Control</a>
            <a class="education-menu-subitem" href="${base}education.html#hkw-oral-healthcare">Oral Healthcare</a>
            <a class="education-menu-subitem" href="${base}education.html#hkw-detoxification">Internal Detoxification</a>
            <a class="education-menu-subitem" href="${base}education.html#hkw-nutrition">Nutrition</a>
            <a class="education-menu-subitem" href="${base}education.html#hkw-fitness">Fitness</a>
          </div>
          <a href="${base}education.html#human-biology">Human Biology</a>
          <a href="${base}education.html#food-safety">Food Safety</a>
          <a href="${base}education.html#science-learning">Science Learning</a>
        </div>
      </li>
      <li><a href="${base}my-learning.html">My Purchases</a></li>
      <li><a href="${base}about.html">About</a></li>
      <li><a href="${base}contact.html">Contact</a></li>
    </ul>`;
  }
  const drop=document.querySelector("header nav .dropdown");
  const toggle=drop&&drop.querySelector(":scope > .site-nav-dropdown-toggle");
  const menu=drop&&drop.querySelector(":scope > .education-mega-menu");
  function closeDrop(){if(!drop||!toggle)return;drop.classList.remove("is-open");toggle.setAttribute("aria-expanded","false");}
  if(drop&&toggle&&menu){
    toggle.addEventListener("click",e=>{e.preventDefault();const open=drop.classList.toggle("is-open");toggle.setAttribute("aria-expanded",String(open));});
    document.addEventListener("click",e=>{if(!drop.contains(e.target))closeDrop();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&drop.classList.contains("is-open")){closeDrop();toggle.focus();}});
  }
  if(nav){
    nav.querySelectorAll("a").forEach(a=>{const href=(a.getAttribute("href")||"").split("#")[0],linkPage=href.split("/").pop();if(linkPage===page){a.classList.add("active");a.setAttribute("aria-current","page");}});
    if(page==="education.html"||page.indexOf("healthy-kids-world")===0){if(toggle)toggle.classList.add("active");}
  }
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener("click",e=>{const selector=a.getAttribute("href"),target=selector&&selector!=="#"&&document.querySelector(selector);if(!target)return;e.preventDefault();const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;target.scrollIntoView({behavior:reduced?"auto":"smooth"});}));
  if("IntersectionObserver"in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add("show");}),{threshold:.15});document.querySelectorAll("main section").forEach(section=>observer.observe(section));}
  const navToggle=document.querySelector(".nav-toggle");
  if(navToggle&&nav){nav.id=nav.id||"primary-navigation";navToggle.setAttribute("aria-controls",nav.id);
    navToggle.addEventListener("click",()=>{const open=nav.classList.toggle("nav-open");navToggle.setAttribute("aria-expanded",String(open));});
    nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{if(a.matches(".site-nav-dropdown-toggle"))return;nav.classList.remove("nav-open");navToggle.setAttribute("aria-expanded","false");closeDrop();}));
    document.addEventListener("click",e=>{if(!nav.classList.contains("nav-open")||nav.contains(e.target)||navToggle.contains(e.target))return;nav.classList.remove("nav-open");navToggle.setAttribute("aria-expanded","false");closeDrop();});
    document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!nav.classList.contains("nav-open"))return;nav.classList.remove("nav-open");navToggle.setAttribute("aria-expanded","false");closeDrop();navToggle.focus();});
  }
});