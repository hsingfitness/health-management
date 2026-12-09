(function () {
  "use strict";
  const pdfBox=document.getElementById("pdf-products"),videoBox=document.getElementById("video-products"),bundleBox=document.getElementById("bundle-products");
  const pdfEmpty=document.getElementById("pdf-empty"),videoEmpty=document.getElementById("video-empty"),bundleEmpty=document.getElementById("bundle-empty"),statusBox=document.getElementById("digital-store-status");
  const formatter=new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD"});
  function setStatus(message){if(statusBox)statusBox.textContent=message;}
  function artwork(product,isVideo){const fallback=isVideo?"assets/images/hkw-video-thumbnail.svg":"assets/images/hkw-pdf-cover.svg";const slug=typeof product.id==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id)?product.id:"";return{src:slug?"assets/images/products/"+slug+".svg":fallback,fallback};}
  function createProductCard(product){
    const isVideo=product.content_type==="digital_video",isBundle=product.content_type==="digital_bundle",card=document.createElement("article");card.className="digital-card";
    const cover=document.createElement("img");cover.className="digital-card__cover";const art=artwork(product,isVideo);cover.src=art.src;cover.onerror=function(){cover.onerror=null;cover.src=art.fallback;};cover.alt=(product.name||"Health Management learning resource")+(isVideo?" video thumbnail":" cover");cover.loading="lazy";cover.decoding="async";card.appendChild(cover);
    const type=document.createElement("p");type.className="digital-card__type";type.textContent=isBundle?"PDF + Video Bundle":isVideo?"Educational Video":"PDF Learning Resource";card.appendChild(type);
    const title=document.createElement("h3");title.textContent=product.name||"Digital learning resource";card.appendChild(title);
    if(product.description){const description=document.createElement("p");description.textContent=product.description;card.appendChild(description);}
    const price=document.createElement("p");price.className="digital-card__price";const amount=Number(product.price);price.textContent=Number.isFinite(amount)&&amount>=0?formatter.format(amount):"Price available at checkout";card.appendChild(price);
    const button=document.createElement("button");button.type="button";button.className="digital-buy";button.textContent="Buy now";button.setAttribute("aria-label","Buy "+(product.name||"digital learning resource"));button.addEventListener("click",function(){startCheckout(product,button);});card.appendChild(button);
    const note=document.createElement("p");note.className="digital-card__note";note.textContent="Secure checkout · Access your purchase from My Purchases";card.appendChild(note);return card;
  }
  function createDemoCard(kind){
    const isVideo=kind==="video",isBundle=kind==="bundle",card=document.createElement("article");card.className="digital-card digital-card--demo";
    const cover=document.createElement("img");cover.className="digital-card__cover";cover.src=isVideo?"assets/images/hkw-video-thumbnail.svg":"assets/images/hkw-pdf-cover.svg";cover.alt=isBundle?"Sample PDF and video bundle artwork":isVideo?"Sample educational video thumbnail":"Sample PDF learning resource cover";cover.loading="lazy";cover.decoding="async";card.appendChild(cover);
    const type=document.createElement("p");type.className="digital-card__type";type.textContent=isBundle?"LEARNING BUNDLE · DEMO":isVideo?"EDUCATIONAL VIDEO · DEMO":"PDF RESOURCE · DEMO";card.appendChild(type);
    const title=document.createElement("h3");title.textContent=isBundle?"Healthy Learning Starter Bundle":isVideo?"Healthy Habits: A 3-Minute Introduction":"Healthy Habits Starter Guide";card.appendChild(title);
    const description=document.createElement("p");description.textContent=isBundle?"A sample learning pack combining a printable guide and a short educational video.":isVideo?"A sample listing showing how a short educational video will appear in the Education Hub.":"A sample printable learning guide with a clear description and practical topic.";card.appendChild(description);
    const note=document.createElement("p");note.className="digital-card__price";note.textContent="Preview only · Not for sale";card.appendChild(note);
    const button=document.createElement("button");button.type="button";button.className="digital-buy";button.disabled=true;button.textContent="Demo — checkout disabled";button.setAttribute("aria-label","Demo product only. Checkout is disabled.");card.appendChild(button);
    const caption=document.createElement("p");caption.className="digital-demo-note";caption.textContent="Sample listing only. No file is attached and no payment can be made.";card.appendChild(caption);return card;
  }
  async function startCheckout(product,button){
    if(typeof isLoggedIn!=="function"||!isLoggedIn()){window.location.href="login.html?redirect="+encodeURIComponent("education.html");return;}
    button.disabled=true;button.textContent="Opening secure checkout…";
    try{
      const response=await fetch(API_BASE+"/payments/create-checkout-session",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+getToken(),"Idempotency-Key":"digital-"+product.id+"-"+crypto.randomUUID()},body:JSON.stringify({type:"marketplace",items:[{product_id:product.id,quantity:1}],success_path:"/my-learning.html?checkout=success",cancel_path:"/education.html?checkout=canceled"})});
      const data=await response.json().catch(function(){return{};});if(!response.ok)throw new Error(data.detail||"Checkout could not be started.");if(!data.checkout_url)throw new Error("The payment provider did not return a checkout link.");
      const checkoutUrl=new URL(data.checkout_url,window.location.origin);if(checkoutUrl.protocol!=="https:")throw new Error("The checkout provider returned an insecure link.");window.location.assign(checkoutUrl.href);
    }catch(error){setStatus(error.message||"Checkout could not be started. Please try again.");button.disabled=false;button.textContent="Try again";}
  }
  async function loadProducts(){
    if(!pdfBox||!videoBox||!bundleBox||!pdfEmpty||!videoEmpty||!bundleEmpty||!statusBox)return;
    const params=new URLSearchParams(window.location.search);if(params.get("checkout")==="canceled")setStatus("Checkout was canceled. No payment was taken.");
    try{
      const response=await fetch(API_BASE+"/products?lang=en");if(!response.ok)throw new Error("The learning-resource catalogue is temporarily unavailable. Please try again later.");
      const products=await response.json();
      // Show all published digital learning products, not only the original Healthy Kids World category.
      const digital=(Array.isArray(products)?products:[]).filter(p=>["digital_video","digital_pdf","digital_bundle"].includes(p.content_type));
      const pdfs=digital.filter(p=>p.content_type==="digital_pdf"),videos=digital.filter(p=>p.content_type==="digital_video"),bundles=digital.filter(p=>p.content_type==="digital_bundle");
      pdfBox.replaceChildren.apply(pdfBox,pdfs.map(createProductCard));videoBox.replaceChildren.apply(videoBox,videos.map(createProductCard));bundleBox.replaceChildren.apply(bundleBox,bundles.map(createProductCard));
      pdfEmpty.hidden=pdfs.length>0;videoEmpty.hidden=videos.length>0;bundleEmpty.hidden=bundles.length>0;
      if(!digital.length){pdfBox.appendChild(createDemoCard("pdf"));videoBox.appendChild(createDemoCard("video"));bundleBox.appendChild(createDemoCard("bundle"));pdfEmpty.hidden=true;videoEmpty.hidden=true;bundleEmpty.hidden=true;setStatus("Demo previews are shown because no live digital learning products are published yet. Demo listings cannot be purchased.");}
      else setStatus("Choose a learning resource to continue to secure checkout. Sign-in is required so your purchase can be linked to your account.");
    }catch(error){pdfEmpty.hidden=false;videoEmpty.hidden=false;bundleEmpty.hidden=false;pdfEmpty.textContent="The PDF catalogue is temporarily unavailable.";videoEmpty.textContent="The video catalogue is temporarily unavailable.";bundleEmpty.textContent="The bundle catalogue is temporarily unavailable.";setStatus(error.message||"The learning-resource catalogue is temporarily unavailable.");}
  }
  document.addEventListener("DOMContentLoaded",loadProducts);
})();