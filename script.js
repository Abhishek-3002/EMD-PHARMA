// EMD PHARMA website interactions
const EMD_PHONE="918000540156";
const EMD_EMAIL="Emdpharmateam@gmail.com";
const $=id=>document.getElementById(id);
const openWhatsApp=message=>window.open("https://wa.me/"+EMD_PHONE+"?text="+encodeURIComponent(message),"_blank","noopener,noreferrer");
const makeId=prefix=>prefix+"-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+Math.random().toString(36).slice(2,7).toUpperCase();
$("year").textContent=new Date().getFullYear();

const menuToggle=$("menuToggle"),mainNav=$("mainNav");
menuToggle?.addEventListener("click",()=>{const open=mainNav.classList.toggle("open");menuToggle.setAttribute("aria-expanded",String(open));});
mainNav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{mainNav.classList.remove("open");menuToggle?.setAttribute("aria-expanded","false");}));

// Every submitted form gets a unique reference and a five-second confirmation popup.
let pendingSubmission=null, popupTimer=null, popupRemaining=5;
function showSubmission({id,message,whatsapp,email=false}){
  pendingSubmission={id,message,whatsapp,email};
  $("submissionReference").textContent=id;
  $("submissionMessage").textContent=message;
  $("submissionWhatsApp").disabled=true;
  $("submissionWhatsApp").textContent="Please wait 5 seconds…";
  $("submissionEmail").hidden=true;
  $("submissionEmail").href="mailto:"+EMD_EMAIL+"?subject="+encodeURIComponent("EMD PHARMA Complaint "+id)+"&body="+encodeURIComponent(whatsapp);
  popupRemaining=5;
  $("submissionCountdown").textContent="WhatsApp option will be available in 5 seconds…";
  $("submissionPopup").hidden=false;
  $("submissionPopup").setAttribute("aria-hidden","false");
  document.body.style.overflow="hidden";
  clearInterval(popupTimer);
  popupTimer=setInterval(()=>{
    popupRemaining--;
    if(popupRemaining<=0){
      clearInterval(popupTimer);
      $("submissionCountdown").textContent="Your message is ready to share.";
      $("submissionWhatsApp").disabled=false;
      $("submissionWhatsApp").textContent="Share on WhatsApp ↗";if(pendingSubmission.email)$("submissionEmail").hidden=false;
    }else $("submissionCountdown").textContent="WhatsApp option will be available in "+popupRemaining+" seconds…";
  },1000);
}
function closeSubmission(){clearInterval(popupTimer);$("submissionPopup").hidden=true;$("submissionPopup").setAttribute("aria-hidden","true");document.body.style.overflow="";}
$("closeSubmission")?.addEventListener("click",closeSubmission);
$("submissionPopup")?.addEventListener("click",e=>{if(e.target===$("submissionPopup"))closeSubmission();});
$("submissionWhatsApp")?.addEventListener("click",()=>{if(pendingSubmission&&!$("submissionWhatsApp").disabled)openWhatsApp(pendingSubmission.whatsapp);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeSubmission();closeCareer();}});

function bindForm(id,prefix,title,formatter,{email=false,after=null}={}){
  $(id)?.addEventListener("submit",e=>{
    e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
    const d=Object.fromEntries(new FormData(form).entries()),ref=makeId(prefix);
    const body=[title,"Reference ID: "+ref,...formatter(d)].join("\n");
    after?.(d,ref);
    showSubmission({id:ref,message:"Thank you. Your "+title.toLowerCase()+" has been prepared.",whatsapp:body,email});
  });
}
bindForm("enquiryForm","ENQ","Business enquiry",d=>["Name: "+d.name,"Mobile: "+d.phone,"Business: "+d.business,"Type: "+d.type,"Address: "+(d.address||"Not provided"),"Message: "+(d.message||"Not provided")]);
bindForm("complaintForm","CMP","Complaint / Support request",d=>["Name: "+d.name,"Mobile: "+d.phone,"Reference: "+(d.reference||"Not provided"),"Issue: "+d.issue,"Details: "+d.details],{email:true});
bindForm("feedbackForm","FDB","Customer feedback",d=>["Name: "+d.name,"Mobile: "+(d.phone||"Not provided"),"Rating: "+d.rating,"Feedback: "+d.feedback]);
bindForm("careerForm","CAR","Career application",d=>["Name: "+d.name,"Mobile: "+d.phone,"Position: "+d.role,"Qualification: "+d.qualification,"Experience: "+(d.experience||"Not provided"),"Location: "+d.location,"Resume: "+(d.resume||"Not provided"),"About: "+(d.about||"Not provided")]);
bindForm("partnerForm","PAR","Partner connection request",d=>["Name: "+d.name,"Mobile: "+d.phone,"Business: "+d.business,"Address: "+d.address,"PIN: "+d.pin,"Email: "+(d.email||"Not provided")],{after:(d,ref)=>{
  window.partnerDetails=d;window.partnerCardNo=ref;
  const fields=[["Name",d.name],["Mobile",d.phone],["Business",d.business],["Address",d.address],["PIN Code",d.pin],["Email",d.email||"Not provided"]];
  $("partnerCardDetails").innerHTML=fields.map(([k,v])=>"<div><small>"+k+"</small><strong>"+escapeHTML(v)+"</strong></div>").join("");
  $("partnerCardNumber").textContent=ref;$("partnerCardWrap").hidden=false;
}});
function escapeHTML(v){const e=document.createElement("span");e.textContent=String(v);return e.innerHTML;}
function drawPartnerCard(){
  if(!window.partnerDetails)return null;
  const d=window.partnerDetails,canvas=document.createElement("canvas");canvas.width=1200;canvas.height=720;const c=canvas.getContext("2d");
  c.fillStyle="#fff";c.fillRect(0,0,1200,720);c.strokeStyle="#1769d2";c.lineWidth=12;c.strokeRect(12,12,1176,696);c.fillStyle="#1769d2";c.fillRect(12,12,1176,150);
  c.fillStyle="#fff";c.font="bold 52px Arial";c.fillText("EMD PHARMA",65,85);c.font="24px Arial";c.fillText("EMERALD MEDICAL DISTRIBUTORS",65,125);
  c.fillStyle="#1769d2";c.font="bold 30px Arial";c.fillText("BUSINESS CONNECTION CARD",65,220);
  [["Name",d.name],["Mobile",d.phone],["Business",d.business],["Address",d.address],["PIN Code",d.pin],["Email",d.email||"Not provided"]].forEach(([k,v],i)=>{const y=290+i*58;c.fillStyle="#6b7b8d";c.font="22px Arial";c.fillText(k.toUpperCase(),65,y);c.fillStyle="#17251e";c.font="bold 27px Arial";c.fillText(String(v).slice(0,58),320,y);});
  c.fillStyle="#1769d2";c.font="bold 24px Arial";c.fillText(window.partnerCardNo,65,660);c.fillStyle="#6b7b8d";c.font="16px Arial";c.fillText("Connection request only — not a supply authorisation",650,660);return canvas;
}
$("downloadPartnerCard")?.addEventListener("click",()=>{const c=drawPartnerCard();if(!c)return;const a=document.createElement("a");a.download=window.partnerCardNo+".png";a.href=c.toDataURL("image/png");a.click();});
$("sharePartnerCard")?.addEventListener("click",()=>{const c=drawPartnerCard();if(!c)return;c.toBlob(async blob=>{const f=new File([blob],window.partnerCardNo+".png",{type:"image/png"});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:"EMD PHARMA Connection Card"});}catch(e){}}else{$("downloadPartnerCard").click();}},"image/png");});
$("sendPartnerWhatsApp")?.addEventListener("click",()=>{if(!window.partnerDetails)return;openWhatsApp(["EMD PHARMA — PARTNER CONNECTION","Card No: "+window.partnerCardNo,...Object.entries(window.partnerDetails).map(([k,v])=>k+": "+(v||"Not provided"))].join("\n"));});

// Delivery checker uses a deliberately limited published PIN list; it does not infer exact road distance.
const SERVICE_PINS=new Set(["334001","334002","334003","334004","334006","334021","334022","334023","334024","334201","334202","334301","334302","334303","334304","334305","334401","334402","334601","334602","334603","334604","334801","334803","334804","334808","331803"]);
$("deliveryForm")?.addEventListener("submit",e=>{
  e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f).entries()),pin=d.pin.trim(),village=d.village.trim();
  const inZone=SERVICE_PINS.has(pin),box=$("deliveryResult");box.className="delivery-result show "+(inZone?"available":"unavailable");
  const mapUrl="https://www.google.com/maps/dir/Bikaner,+Rajasthan/"+encodeURIComponent(village+", Rajasthan "+pin);
  box.innerHTML=(inZone?"<strong>Likely serviceable — confirmation required</strong>"+escapeHTML(village)+", PIN "+pin+" is in our preliminary Bikaner-area PIN list. Please share your address with EMD for route confirmation.":"<strong>Delivery is not available here yet</strong>"+escapeHTML(village)+", PIN "+pin+" is not currently in our listed service area. We will try to expand to your location soon. Thank you.")+"<br><a target='_blank' rel='noopener' href='"+mapUrl+"'>View route from Bikaner on Google Maps ↗</a>";
  const ref=makeId("DLV"),msg=["EMD PHARMA — DELIVERY AREA CHECK","Reference ID: "+ref,"Village/Town: "+village,"PIN: "+pin,"Preliminary status: "+(inZone?"Likely serviceable; confirm route":"Not currently listed")].join("\n");
  showSubmission({id:ref,message:"Your delivery-area check is complete. Please share the result with our team for confirmation.",whatsapp:msg});
});

// Career modal
const careerModal=$("career");
function closeCareer(){if(careerModal){careerModal.hidden=true;careerModal.setAttribute("aria-hidden","true");document.body.style.overflow="";}}
$("careerNavLink")?.addEventListener("click",e=>{e.preventDefault();careerModal.hidden=false;careerModal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";$("careerForm")?.querySelector("input")?.focus();mainNav?.classList.remove("open");});
$("closeCareer")?.addEventListener("click",closeCareer);
careerModal?.addEventListener("click",e=>{if(e.target===careerModal)closeCareer();});
// Subtle reveal-on-scroll motion for section content.
const revealTargets=document.querySelectorAll(".section,.join-banner,.contact-section,.trust-strip");
revealTargets.forEach(el=>el.classList.add("reveal-ready"));
if("IntersectionObserver" in window){
 const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("revealed");revealObserver.unobserve(entry.target);}}),{threshold:.08});
 revealTargets.forEach(el=>revealObserver.observe(el));
}else revealTargets.forEach(el=>el.classList.add("revealed"));
let installPrompt;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=$("installApp");if(b)b.hidden=false;});
$("installApp")?.addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installApp").hidden=true;});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
