import { supabase } from "./supabase-client.js";
// EMD PHARMA website interactions
const EMD_PHONE="917357204736";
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
function showSubmission({id,message,whatsapp,email=false,status="success",heading="Thank you!"}){
  pendingSubmission={id,message,whatsapp,email};
  const dialog=$("submissionPopup").querySelector(".submission-dialog");
  dialog.classList.remove("status-success","status-available","status-unavailable");
  dialog.classList.add("status-"+status);
  $("submissionTitle").textContent=heading;
  $("submissionReference").textContent=id;
  $("submissionMessage").textContent=message;
  $("submissionWhatsApp").disabled=true;
  $("submissionWhatsApp").textContent="Please wait 5 seconds…";
  $("submissionEmail").hidden=true;
  $("submissionEmail").href="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(EMD_EMAIL)+"&su="+encodeURIComponent("EMD PHARMA Complaint "+id)+"&body="+encodeURIComponent(whatsapp);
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
  $(id)?.addEventListener("submit",async e=>{
    e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
    const d=Object.fromEntries(new FormData(form).entries()),ref=makeId(prefix);
    const body=[title,"Reference ID: "+ref,...formatter(d)].join("\n");
    try{
      if(after){const saved=await after(d,ref);if(saved===false)return;}
      showSubmission({id:ref,message:"Thank you. Your "+title.toLowerCase()+" has been saved for the EMD team.",whatsapp:body,email});
    }catch(error){console.error(error);alert("Your details could not be saved. Please try again. "+(error.message||""));}
  });
}
bindForm("enquiryForm","ENQ","Business enquiry",d=>["Name: "+d.name,"Mobile: "+d.phone,"Business: "+d.business,"Type: "+d.type,"Address: "+(d.address||"Not provided"),"Message: "+(d.message||"Not provided")],{after:async(d,ref)=>{const {error}=await supabase.from("business_enquiries").insert({enquiry_number:ref,business_name:d.business,contact_name:d.name,phone:d.phone,city:d.address||"",enquiry_type:d.type,message:d.message||""});if(error)throw error;}});
bindForm("complaintForm","CMP","Complaint / Support request",d=>["Name: "+d.name,"Mobile: "+d.phone,"Reference: "+(d.reference||"Not provided"),"Issue: "+d.issue,"Details: "+d.details],{email:true,after:async(d,ref)=>{const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:"complaint",name:d.name,phone:d.phone,subject:d.issue,details:(d.reference?"Reference: "+d.reference+" | ":"")+d.details});if(error)throw error;}});
bindForm("feedbackForm","FDB","Customer feedback",d=>["Name: "+d.name,"Mobile: "+(d.phone||"Not provided"),"Rating: "+d.rating,"Feedback: "+d.feedback],{after:async(d,ref)=>{const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:"feedback",name:d.name,phone:d.phone||"Not provided",subject:d.rating,details:d.feedback});if(error)throw error;}});
bindForm("careerForm","CAR","Career application",d=>["Name: "+d.name,"Mobile: "+d.phone,"Position: "+d.role,"Qualification: "+d.qualification,"Experience: "+(d.experience||"Not provided"),"Location: "+d.location,"Resume: "+(d.resume||"Not provided"),"About: "+(d.about||"Not provided")],{after:async(d,ref)=>{const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:"career",name:d.name,phone:d.phone,subject:d.role,details:["Qualification: "+d.qualification,"Experience: "+(d.experience||""),"Location: "+d.location,"Resume: "+(d.resume||""),"About: "+(d.about||"")].join("\n")});if(error)throw error;}});
bindForm("partnerForm","PAR","Partner connection request",d=>["Name: "+d.name,"Mobile: "+d.phone,"Business: "+d.business,"Address: "+d.address,"PIN: "+d.pin,"Email: "+(d.email||"Not provided")],{after:async(d,ref)=>{const {error}=await supabase.from("business_enquiries").insert({enquiry_number:ref,business_name:d.business,contact_name:d.name,phone:d.phone,email:d.email||null,city:d.address,enquiry_type:"Medical store registration",message:"PIN: "+d.pin});if(error)throw error;const {error:supportError}=await supabase.from("support_requests").insert({reference_number:ref+"-REG",request_type:"partner_registration",name:d.name,phone:d.phone,subject:d.business,details:"Address: "+d.address+" | PIN: "+d.pin});if(supportError)throw supportError;
  window.partnerDetails=d;window.partnerCardNo=ref;
  const fields=[["Name",d.name],["Mobile",d.phone],["Business",d.business],["Address",d.address],["PIN Code",d.pin],["Email",d.email||"Not provided"]];
  if($("partnerCardDetails"))$("partnerCardDetails").innerHTML=fields.map(([k,v])=>"<div><small>"+k+"</small><strong>"+escapeHTML(v)+"</strong></div>").join("");
  if($("partnerCardNumber"))$("partnerCardNumber").textContent=ref;
  if($("partnerCardWrap"))$("partnerCardWrap").hidden=false;
}});
function escapeHTML(v){const e=document.createElement("span");e.textContent=String(v);return e.innerHTML;}
function drawPartnerCard(){
 if(!window.partnerDetails)return null;
 const d=window.partnerDetails,canvas=document.createElement("canvas");canvas.width=1200;canvas.height=760;const c=canvas.getContext("2d");
 const round=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
 c.fillStyle="#eaf1fb";c.fillRect(0,0,1200,760);
 const bg=c.createLinearGradient(35,35,1165,725);bg.addColorStop(0,"#ffffff");bg.addColorStop(1,"#f4f8ff");
 round(24,24,1152,712,34);c.fillStyle=bg;c.fill();c.save();round(24,24,1152,712,34);c.clip();
 const head=c.createLinearGradient(24,24,1176,240);head.addColorStop(0,"#0e3974");head.addColorStop(1,"#2878d5");c.fillStyle=head;c.fillRect(24,24,1152,210);
 c.globalAlpha=.12;c.fillStyle="#fff";c.beginPath();c.arc(1080,75,190,0,Math.PI*2);c.fill();c.beginPath();c.arc(1010,220,110,0,Math.PI*2);c.fill();c.globalAlpha=1;
 c.fillStyle="#fff";c.font="800 58px Arial";c.fillText("EMD PHARMA",78,112);c.font="22px Arial";c.fillText("EMERALD MEDICAL DISTRIBUTORS",82,155);
 c.fillStyle="#dbeafe";c.font="bold 17px Arial";c.fillText("BUSINESS CONNECTION",82,195);
 c.fillStyle="#183454";c.font="bold 27px Arial";c.fillText("PARTNER DETAILS",78,295);
 c.fillStyle="#2878d5";c.fillRect(78,316,75,5);
 const entries=[["FULL NAME",d.name],["MOBILE NUMBER",d.phone],["BUSINESS / STORE",d.business],["PIN CODE",d.pin],["BUSINESS ADDRESS",d.address],["EMAIL",d.email||"Not provided"]];
 entries.forEach(([label,value],i)=>{const col=i%2,row=Math.floor(i/2),x=78+col*545,y=375+row*105;c.fillStyle="#71839a";c.font="bold 15px Arial";c.fillText(label,x,y);c.fillStyle="#152a45";c.font="bold 25px Arial";let text=String(value||"—");while(c.measureText(text).width>475&&text.length>5)text=text.slice(0,-4)+"…";c.fillText(text,x,y+39);});
 c.strokeStyle="#d9e4f3";c.lineWidth=2;c.beginPath();c.moveTo(78,650);c.lineTo(1120,650);c.stroke();
 c.fillStyle="#1769d2";c.font="bold 20px Arial";c.fillText(window.partnerCardNo,78,690);
 c.fillStyle="#75869a";c.font="16px Arial";c.fillText("Connection request only · Not a supply authorisation",550,690);
 c.restore();return canvas;
}
$("downloadPartnerCard")?.addEventListener("click",()=>{const c=drawPartnerCard();if(!c)return;const a=document.createElement("a");a.download=window.partnerCardNo+".png";a.href=c.toDataURL("image/png");a.click();});
$("sharePartnerCard")?.addEventListener("click",()=>{const c=drawPartnerCard();if(!c)return;c.toBlob(async blob=>{const f=new File([blob],window.partnerCardNo+".png",{type:"image/png"});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:"EMD PHARMA Connection Card"});}catch(e){}}else{$("downloadPartnerCard").click();}},"image/png");});
$("sendPartnerWhatsApp")?.addEventListener("click",()=>{if(!window.partnerDetails)return;openWhatsApp(["EMD PHARMA — PARTNER CONNECTION","Card No: "+window.partnerCardNo,...Object.entries(window.partnerDetails).map(([k,v])=>k+": "+(v||"Not provided"))].join("\n"));});

// Delivery checker: PIN is optional; recognised village/city names work on their own.
const AREA_PIN_MAP={
 "bikaner":"334001","bikaner city":"334001","gangashahar":"334401","ganga shahar":"334401","bhinasar":"334403",
 "nokha":"334803","sri dungargarh":"331803","shri dungargarh":"331803","dungargarh":"331803","deshnok":"334801","deshnoke":"334801",
 "napasar":"334201","lunkaransar":"334603","khajuwala":"334023","kolayat":"334302","sri kolayat":"334302",
 "bajju":"334305","pugal":"334808","gajner":"334024","udairamsar":"334402","udasar":"334022","sinthal":"334202",
 "panchoo":"334804","panchu":"334804","himatsar":"334802","jamsar":"334601","kalu":"334602","mahajan":"334604",
 "diyatra":"334303","chhatargarh":"334021","chhatararh":"334021","momasar":"331801","sudsar":"331811",
 "bangalanagar":"334004","bangla nagar":"334004","pawanpuri":"334003","beechwal":"334006","bichhwal":"334006","ndc bikaner":"334002",
 "anopsagar":"334001","shivbari":"334001","karmisar":"334001","nathusar":"334001","raisar":"334001",
 "बीकानेर":"334001","गंगाशहर":"334401","भीनासर":"334403","नोखा":"334803","डूंगरगढ़":"331803","देशनोक":"334801",
 "नापासर":"334201","लूणकरणसर":"334603","खाजूवाला":"334023","कोलायत":"334302","बज्जू":"334305","पूगल":"334808",
 "गजनेर":"334024","उदासर":"334022","पांचू":"334804","हिमतसर":"334802","जामसर":"334601","कालू":"334602","महाजन":"334604"
};
const SERVICE_PINS=new Set(["331801","331803","331811","334001","334002","334003","334004","334006","334021","334022","334023","334024","334201","334202","334302","334303","334305","334401","334402","334403","334601","334602","334603","334604","334801","334802","334803","334804","334808"]);
function normalizePlace(value){return String(value||"").trim().toLocaleLowerCase("en-IN").replace(/[.,]/g," ").replace(/\s+/g," ");}
function resolvePlace(value){
 const key=normalizePlace(value);
 if(AREA_PIN_MAP[key])return AREA_PIN_MAP[key];
 const match=Object.keys(AREA_PIN_MAP).find(name=>name.length>3&&(key.includes(name)||name.includes(key)));
 return match?AREA_PIN_MAP[match]:null;
}
$("deliveryForm")?.addEventListener("submit",async e=>{
 e.preventDefault();
 const f=e.currentTarget;
 if(!f.reportValidity())return;
 const d=Object.fromEntries(new FormData(f).entries()),pin=String(d.pin||"").trim(),village=String(d.village||"").trim();
 if(!pin&&!village){$("deliveryResult").className="delivery-result show unavailable";$("deliveryResult").textContent="Please enter a village/city name or a PIN code.";f.elements.village.focus();return;}
 if(pin&&!/^[0-9]{6}$/.test(pin)){f.elements.pin.setCustomValidity("Please enter a valid 6-digit PIN code.");f.reportValidity();f.elements.pin.setCustomValidity("");return;}
 const namePin=resolvePlace(village),pinMatch=pin?SERVICE_PINS.has(pin):false,conflict=Boolean(pin&&namePin&&pin!==namePin),inZone=!conflict&&(pin?pinMatch:Boolean(namePin)),resolvedPin=pin||namePin||"Not provided";
 const box=$("deliveryResult");box.className="delivery-result show "+(inZone?"available":"unavailable");
 const placeLabel=village||"PIN "+pin,mapUrl="https://www.google.com/maps/dir/Bikaner,+Rajasthan/"+encodeURIComponent(placeLabel+", Rajasthan "+(pin||namePin||""));
 const resultText=inZone?"<strong>Delivery may be available — confirmation required</strong>"+escapeHTML(placeLabel)+(resolvedPin!=="Not provided"?", PIN "+resolvedPin:"")+". This location is in EMD's current preliminary service-area list. Our team must confirm the exact route and address.":"<strong>Delivery is not available here yet</strong>"+escapeHTML(placeLabel)+(pin?", PIN "+pin:"")+". This location is not in our current service-area list. We will try to expand here soon. Thank you.";
 box.innerHTML=resultText+"<br><a target='_blank' rel='noopener' href='"+mapUrl+"'>View route from Bikaner on Google Maps ↗</a>";
 const ref=makeId("DLV"),statusText=inZone?"Potentially serviceable; route confirmation required":"Not currently listed";
 const msg=["EMD PHARMA — DELIVERY AREA CHECK","Reference ID: "+ref,"Village/Town: "+(village||"Not provided"),"PIN: "+(pin||"Not provided"),"Preliminary status: "+statusText].join("\n");
 const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:"delivery_help",name:"Website visitor",phone:"Not provided",subject:"Delivery area check — "+statusText,details:["Village/Town: "+(village||"Not provided"),"PIN: "+(pin||"Not provided"),"Resolved PIN: "+resolvedPin,"Preliminary status: "+statusText].join("\n")});
 if(error){console.error("Delivery check could not be saved",error);alert("Your delivery result is shown, but the request could not be saved. Please contact EMD on WhatsApp.");return;}
 showSubmission({id:ref,message:inZone?"Your location is in our preliminary delivery area. Please confirm the exact address with our team.":"Delivery is not currently listed for this location. We will try to expand soon.",whatsapp:msg,status:inZone?"available":"unavailable",heading:inZone?"Delivery may be available":"Delivery not available yet"});
});

// Public order tracking: the database function only returns a status when both reference and phone match.
$("orderTrackingForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form).entries());
  const button=form.querySelector('button[type="submit"]');
  const result=$("orderTrackingResult");
  button.disabled=true;
  button.textContent="Checking status…";
  result.className="tracking-result";
  result.replaceChildren();
  try{
    const {data:rows,error}=await supabase.rpc("lookup_store_order_status",{
      p_order_number:String(data.order_number||"").trim(),
      p_phone:String(data.phone||"").trim()
    });
    if(error)throw error;
    const order=Array.isArray(rows)?rows[0]:null;
    if(!order){
      result.className="tracking-result tracking-error";
      result.textContent="We could not find a matching request. Check the order reference and registered mobile number, or contact EMD support.";
      return;
    }
    const labels={
      new:"Request received",confirmed:"Confirmed",processing:"Processing",packed:"Packed",
      out_for_delivery:"Out for delivery",delivered:"Delivered",rejected:"Not accepted",rescheduled:"Rescheduled"
    };
    const status=String(order.order_status||"new").toLowerCase();
    const title=labels[status]||status.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
    const heading=document.createElement("strong");
    heading.textContent=title;
    const ref=document.createElement("span");
    ref.textContent="Reference: "+order.order_number;
    const updated=document.createElement("small");
    const date=order.updated_at||order.created_at;
    updated.textContent="Last updated: "+(date?new Date(date).toLocaleString("en-IN"):"Not available");
    result.className="tracking-result tracking-success";
    result.append(heading,ref,updated);
    const help=document.createElement("a");
    help.href="https://wa.me/917357204736?text="+encodeURIComponent("EMD PHARMA order status help\nReference: "+order.order_number+"\nStatus shown: "+title);
    help.target="_blank";help.rel="noopener";help.textContent="Need help? Contact EMD on WhatsApp ↗";
    result.append(help);
  }catch(error){
    console.error(error);
    result.className="tracking-result tracking-error";
    result.textContent="Order tracking is temporarily unavailable. Please contact EMD PHARMA on WhatsApp.";
  }finally{
    button.disabled=false;
    button.innerHTML='Check order status <span>→</span>';
  }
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


// Unified EMD Connect Desk — one public form routes all request types into the admin inbox.
$("connectForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  if(!form.reportValidity())return;
  const d=Object.fromEntries(new FormData(form).entries());
  const ref=makeId("EMD");
  const type=String(d.request_type||"general_support");
  const labels={
    business_enquiry:"Business / Wholesale Enquiry",
    partner_registration:"Medical Store Registration",
    product_enquiry:"Product / Bulk Requirement",
    delivery_help:"Delivery Area / Address Query",
    complaint:"Complaint / Support",
    feedback:"Feedback / Suggestion"
  };
  const title=labels[type]||"EMD Website Request";
  const details=[
    "Request type: "+title,
    "Business: "+(d.business||"Not provided"),
    "City / Village: "+(d.city||"Not provided"),
    "PIN: "+(d.pin||"Not provided"),
    "Address: "+(d.address||"Not provided"),
    "Reference: "+(d.reference||"Not provided"),
    "Message: "+d.details
  ].join("\\n");
  const button=form.querySelector('button[type="submit"]');
  button.disabled=true;button.textContent="Submitting request…";
  try{
    const {error}=await supabase.from("support_requests").insert({
      reference_number:ref,
      request_type:type,
      name:d.name,
      phone:d.phone,
      subject:title,
      details
    });
    if(error)throw error;
    if(["business_enquiry","partner_registration","product_enquiry"].includes(type)){
      const {error:businessError}=await supabase.from("business_enquiries").insert({
        enquiry_number:ref,
        business_name:d.business||"Not provided",
        contact_name:d.name,
        phone:d.phone,
        city:[d.city,d.pin,d.address].filter(Boolean).join(", "),
        enquiry_type:title,
        message:details
      });
      if(businessError)console.warn("Support request saved; business enquiry mirror was not saved:",businessError);
    }
    const whatsapp=[
      "EMD PHARMA — "+title,
      "Reference ID: "+ref,
      "Name: "+d.name,
      "Mobile: "+d.phone,
      "Business: "+(d.business||"Not provided"),
      "City / Village: "+(d.city||"Not provided"),
      "PIN: "+(d.pin||"Not provided"),
      "Address: "+(d.address||"Not provided"),
      "Earlier reference: "+(d.reference||"Not provided"),
      "Message: "+d.details
    ].join("\\n");
    form.reset();
    showSubmission({id:ref,message:"Your request has been saved in the EMD Connect Desk. Keep this reference ID for follow-up.",whatsapp});
  }catch(error){
    console.error("EMD Connect Desk submission failed:",error);
    alert("Your request could not be saved. Please try again or contact EMD on WhatsApp.");
  }finally{
    button.disabled=false;button.innerHTML='Submit Request <span>↗</span>';
  }
});
