// EMD PHARMA website interactions.
// Add the official WhatsApp number below using country code, digits only (example: 91XXXXXXXXXX).
const EMD_WHATSAPP_NUMBER = "918000540156";

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle?.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
}));
document.getElementById("year").textContent = new Date().getFullYear();

document.getElementById("enquiryForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  if (!/^[0-9]{10,15}$/.test(EMD_WHATSAPP_NUMBER)) {
    document.getElementById("formSuccess").textContent =
      "Form is ready. Add EMD_WHATSAPP_NUMBER in script.js to enable direct WhatsApp submission.";
    return;
  }
  const data = new FormData(form);
  const message = [
    "Hello EMD PHARMA, I would like to make a business enquiry.",
    `Name: ${data.get("name")}`,
    `Mobile: ${data.get("phone")}`,
    `Business: ${data.get("business")}`,
    `Enquiry type: ${data.get("type")}`,
    `Address/City: ${data.get("address") || "Not provided"}`,
    `Message: ${data.get("message") || "Not provided"}`
  ].join("\n");
  window.open(`https://wa.me/${EMD_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  document.getElementById("formSuccess").textContent = "Your WhatsApp enquiry has been prepared.";
});


const EMD_PHONE = "918000540156";
const openWhatsApp = message => window.open(`https://wa.me/${EMD_PHONE}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
const bindWhatsAppForm = (id, makeMessage) => {
  document.getElementById(id)?.addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    openWhatsApp(makeMessage(data));
    const button = form.querySelector('button[type="submit"]');
    if (button) { const old = button.innerHTML; button.textContent = "WhatsApp opened"; setTimeout(() => button.innerHTML = old, 2200); }
  });
};
let partnerDetails = null;
let partnerCardNo = "";
bindWhatsAppForm("complaintForm", d => ["EMD PHARMA — SUPPORT REQUEST",`Name: ${d.name}`,`Mobile: ${d.phone}`,`Reference: ${d.reference || "Not provided"}`,`Issue: ${d.issue}`,`Details: ${d.details}`].join("\n"));
bindWhatsAppForm("feedbackForm", d => ["EMD PHARMA — FEEDBACK",`Name: ${d.name}`,`Mobile: ${d.phone || "Not provided"}`,`Rating: ${d.rating}`,`Feedback: ${d.feedback}`].join("\n"));
document.getElementById("partnerForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  partnerDetails = Object.fromEntries(new FormData(form).entries());
  partnerCardNo = "EMD-" + new Date().toISOString().slice(0,10).replaceAll("-","") + "-" + Math.random().toString(36).slice(2,8).toUpperCase();
  const fields = [["Name",partnerDetails.name],["Mobile",partnerDetails.phone],["Business",partnerDetails.business],["Address",partnerDetails.address],["PIN Code",partnerDetails.pin],["Email",partnerDetails.email || "Not provided"]];
  document.getElementById("partnerCardDetails").innerHTML = fields.map(([k,v]) => `<div><small>${k}</small><strong>${escapeCardText(v)}</strong></div>`).join("");
  document.getElementById("partnerCardNumber").textContent = partnerCardNo;
  document.getElementById("partnerCardWrap").hidden = false;
  document.getElementById("partnerCardWrap").scrollIntoView({behavior:"smooth",block:"start"});
});
function escapeCardText(value) { const el=document.createElement("span"); el.textContent=String(value); return el.innerHTML; }
function drawPartnerCard() {
  const canvas=document.createElement("canvas"); canvas.width=1200; canvas.height=720;
  const c=canvas.getContext("2d"); c.fillStyle="#fff"; c.fillRect(0,0,1200,720);
  c.strokeStyle="#087a55"; c.lineWidth=12; c.strokeRect(12,12,1176,696);
  c.fillStyle="#087a55"; c.fillRect(12,12,1176,150);
  c.fillStyle="#fff"; c.font="bold 52px Arial"; c.fillText("EMD PHARMA",65,85);
  c.font="24px Arial"; c.fillText("EMERALD MEDICAL DISTRIBUTORS",65,125);
  c.fillStyle="#087a55"; c.font="bold 30px Arial"; c.fillText("BUSINESS CONNECTION CARD",65,220);
  const labels=[["Name",partnerDetails.name],["Mobile",partnerDetails.phone],["Business",partnerDetails.business],["Address",partnerDetails.address],["PIN Code",partnerDetails.pin],["Email",partnerDetails.email||"Not provided"]];
  let y=290; labels.forEach(([k,v])=>{c.fillStyle="#6b7b72";c.font="22px Arial";c.fillText(k.toUpperCase(),65,y);c.fillStyle="#17251e";c.font="bold 27px Arial";c.fillText(String(v).slice(0,58),320,y);y+=58;});
  c.fillStyle="#087a55";c.font="bold 24px Arial";c.fillText(partnerCardNo,65,660);
  c.fillStyle="#6b7b72";c.font="16px Arial";c.fillText("Connection request only — not a supply authorisation",650,660);
  return canvas;
}
document.getElementById("downloadPartnerCard")?.addEventListener("click",()=>{if(!partnerDetails)return;const a=document.createElement("a");a.download=partnerCardNo+".png";a.href=drawPartnerCard().toDataURL("image/png");a.click();});
document.getElementById("sharePartnerCard")?.addEventListener("click",async()=>{if(!partnerDetails)return;const canvas=drawPartnerCard();canvas.toBlob(async blob=>{const file=new File([blob],partnerCardNo+".png",{type:"image/png"});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:"EMD PHARMA Connection Card"});}catch(e){}}else{const a=document.createElement("a");a.download=file.name;a.href=URL.createObjectURL(blob);a.click();URL.revokeObjectURL(a.href);}}, "image/png");});
document.getElementById("sendPartnerWhatsApp")?.addEventListener("click",()=>{if(!partnerDetails)return;openWhatsApp(["EMD PHARMA — PARTNER CONNECTION",`Card No: ${partnerCardNo}`,...Object.entries(partnerDetails).map(([k,v])=>`${k}: ${v||"Not provided"}`)].join("\n"));});
let installPrompt;window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;const b=document.getElementById("installApp");if(b)b.hidden=false;});
document.getElementById("installApp")?.addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;document.getElementById("installApp").hidden=true;});
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

// Career form opens as a separate modal from the Career navigation link.
const careerModal=document.getElementById("career");
const careerLink=document.getElementById("careerNavLink");
const closeCareer=()=>{if(careerModal){careerModal.hidden=true;careerModal.setAttribute("aria-hidden","true");document.body.style.overflow="";}};
careerLink?.addEventListener("click",event=>{event.preventDefault();if(careerModal){careerModal.hidden=false;careerModal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";document.getElementById("careerTitle")?.scrollIntoView({block:"nearest"});document.getElementById("careerForm")?.querySelector("input")?.focus();}mainNav?.classList.remove("open");menuToggle?.setAttribute("aria-expanded","false");});
document.getElementById("closeCareer")?.addEventListener("click",closeCareer);
careerModal?.addEventListener("click",event=>{if(event.target===careerModal)closeCareer();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeCareer();});
bindWhatsAppForm("careerForm",d=>["EMD PHARMA — CAREER APPLICATION",`Name: ${d.name}`,`Mobile: ${d.phone}`,`Position: ${d.role}`,`Qualification: ${d.qualification}`,`Experience: ${d.experience||"Not provided"}`,`Preferred location: ${d.location}`,`Resume: ${d.resume||"Not provided"}`,`About: ${d.about||"Not provided"}`].join("\\n"));
