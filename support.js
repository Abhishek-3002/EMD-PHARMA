import { supabase } from "./supabase-client.js";
const $=id=>document.getElementById(id);
const setMessage=(message,type="")=>{const el=$("supportMessage");el.textContent=message;el.className="support-message "+type;};
const categories={order_help:"Order Help",delivery_help:"Delivery Help",payment_help:"Payment Help",return_exchange:"Return & Exchange",damaged_product:"Damaged Product",missing_items:"Missing Items",wrong_product:"Wrong Product",product_enquiry:"Product Enquiry",stock_enquiry:"Stock Enquiry",billing_help:"Invoice & GST",account_help:"Account Help",login_help:"Login & Password",business_enquiry:"Business Enquiry",general_support:"Other Support"};
let currentUser=null;
$("supportYear").textContent=new Date().getFullYear();
$("sendOtpForm").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const d=Object.fromEntries(new FormData(form).entries()),btn=form.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Signing in…";setMessage("");try{const {data,error}=await supabase.auth.signInWithPassword({email:String(d.email).trim().toLowerCase(),password:d.password});if(error)throw error;currentUser=data.user;await showTicketPanel();}catch(err){setMessage(err.message==="Invalid login credentials"?"Email or password is incorrect. If you are new, create an EMD account first.":err.message||"Login failed.");}finally{btn.disabled=false;btn.textContent="Login to Help Desk →";}});
$("forgotHelpPassword").addEventListener("click",async()=>{const email=$("sendOtpForm").elements.email.value.trim().toLowerCase();if(!email){setMessage("Enter your registered email first.");return;}try{const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/account.html#reset"});if(error)throw error;setMessage("If this account exists, a secure password reset link has been requested. Check Inbox and Spam.","success");}catch(err){setMessage(err.message||"Could not request password reset.");}});
$("accountHelpForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f).entries()),ref="ACC-"+Date.now().toString(36).toUpperCase();const b=f.querySelector('[type="submit"]');b.disabled=true;b.textContent="Submitting…";try{const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:"account_help",name:d.email,phone:d.phone,subject:d.issue,details:d.details+" | Registered email: "+d.email});if(error)throw error;$("accountHelpMessage").textContent="Request received. Your reference ID is "+ref+". EMD support will review it.";f.reset();}catch(err){$("accountHelpMessage").textContent="Could not submit the request: "+(err.message||"Please contact EMD on WhatsApp.");}finally{b.disabled=false;b.textContent="Submit Account Help Request →";}});
async function showTicketPanel(){
 const {data:{user}}=await supabase.auth.getUser();currentUser=user;
 if(!user){$("authPanel").hidden=false;$("ticketPanel").hidden=true;return;}
 $("authPanel").hidden=true;$("ticketPanel").hidden=false;
 $("signedInEmail").textContent=user.email||"Signed in";
 setMessage("You are securely signed in. Your support tickets are private to this account.","success");
 await loadTickets();
}
$("ticketForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
 const {data:{user}}=await supabase.auth.getUser();if(!user){setMessage("Your session expired. Please sign in again.");$("authPanel").hidden=false;$("ticketPanel").hidden=true;return;}
 const d=Object.fromEntries(new FormData(form).entries());
 const ref="EMD-HLP-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+crypto.randomUUID().slice(0,5).toUpperCase();
 const details=[d.details,d.reference?"Reference: "+d.reference:""].filter(Boolean).join("\n\n");
 const btn=$("submitTicket");btn.disabled=true;btn.textContent="Creating ticket…";setMessage("");
 try{
  const {error}=await supabase.from("support_requests").insert({reference_number:ref,request_type:d.category,name:d.name,phone:d.phone,email:user.email,subject:categories[d.category]||"Support",details,user_id:user.id});
  if(error)throw error;
  $("newTicketRef").textContent=ref;$("ticketSuccess").hidden=false;form.reset();
  setMessage("Your ticket has been saved. Keep the reference number for follow-up.","success");
  await loadTickets();
 }catch(err){setMessage(err.message||"Ticket could not be saved. Please try again.");}
 finally{btn.disabled=false;btn.textContent="Create Support Ticket →";}
});
async function loadTickets(){
 const list=$("myTicketsList");list.replaceChildren();
 const {data:{user}}=await supabase.auth.getUser();if(!user)return;
 const {data,error}=await supabase.from("support_requests").select("reference_number,request_type,subject,details,status,created_at,updated_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(30);
 if(error){list.textContent="Ticket history is temporarily unavailable.";return;}
 if(!data?.length){const p=document.createElement("p");p.className="empty-tickets";p.textContent="You have not created any support tickets yet.";list.append(p);return;}
 for(const ticket of data){
  const card=document.createElement("article");card.className="ticket-item";
  const top=document.createElement("div");top.className="ticket-item-top";
  const ref=document.createElement("span");ref.textContent=ticket.reference_number;
  const status=document.createElement("span");status.className="ticket-status";status.textContent=(ticket.status||"new").replaceAll("_"," ").toUpperCase();
  top.append(ref,status);
  const title=document.createElement("strong");title.textContent=ticket.subject||categories[ticket.request_type]||"Support Request";
  const details=document.createElement("p");details.textContent=ticket.details||"No additional details";
  const date=document.createElement("p");date.textContent="Created: "+new Date(ticket.created_at).toLocaleString("en-IN");
  card.append(top,title,details,date);list.append(card);
 }
}
$("refreshTickets").addEventListener("click",loadTickets);
$("signOut").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;$("ticketPanel").hidden=true;$("authPanel").hidden=false;$("sendOtpForm").hidden=false;$("sendOtpForm").reset();$("ticketSuccess").hidden=true;setMessage("You have signed out.","success");});
$("copyTicketRef").addEventListener("click",async()=>{const ref=$("newTicketRef").textContent;try{await navigator.clipboard.writeText(ref);setMessage("Ticket ID copied.","success");}catch{setMessage("Please copy this ticket ID: "+ref);}});
$("helpCategoryGrid").addEventListener("click",e=>{const btn=e.target.closest("[data-category]");if(!btn)return;$("ticketCategory").value=btn.dataset.category;$("create-ticket").scrollIntoView({behavior:"smooth"});});
$("helpSearch").addEventListener("input",e=>{
 const q=e.target.value.trim().toLowerCase();let visible=0;
 document.querySelectorAll(".help-category").forEach(card=>{const match=!q||card.textContent.toLowerCase().includes(q)||card.dataset.category.includes(q);card.hidden=!match;if(match)visible++;});
 document.querySelectorAll("#helpFaqList details").forEach(item=>{const match=!q||item.textContent.toLowerCase().includes(q)||(item.dataset.search||"").includes(q);item.hidden=!match;});
 $("noSearchResults").hidden=visible>0||!q;
});
supabase.auth.getSession().then(({data})=>{if(data.session)showTicketPanel();});
supabase.auth.onAuthStateChange((_event,session)=>{if(session?.user)showTicketPanel();});


/* Guided FAQ assistant: deterministic answers, no medical advice or unsupported live claims. */
const assistantReplies=[
 {keys:["track","order status","order number"],answer:"To track an EMD STORE request, open the Track Order section and enter your order reference plus the registered mobile number. <a href='index.html#track-order'>Open Track Order ↗</a> If it still does not appear, create an Order Help ticket."},
 {keys:["deliver","delivery","pin","village","address"],answer:"Use the delivery checker to make a preliminary location check. Final availability depends on your exact address and route confirmation. <a href='index.html#delivery'>Check delivery area ↗</a>"},
 {keys:["payment","paid","upi","pending","due"],answer:"For a payment issue, create a Payment Help ticket and include your order reference and payment date. Never share your UPI PIN, OTP or bank password."},
 {keys:["return","exchange","refund","cancel"],answer:"Return, exchange or cancellation requests depend on the order stage and applicable policy. Create a Return & Exchange ticket with your order reference so the team can review it."},
 {keys:["damage","broken","leak","damaged"],answer:"Choose Damaged Product and describe the issue. Keep the invoice and outer packaging available for review. The EMD team will confirm the next steps."},
 {keys:["missing","short","less item","quantity"],answer:"Choose Missing Items and mention the invoice/order reference, item name and quantity difference. The team will review the supply details."},
 {keys:["wrong","incorrect"],answer:"Choose Wrong Product and share the item received and the item expected, along with your order reference."},
 {keys:["invoice","gst","bill","billing"],answer:"Choose Invoice & GST and include your invoice or order reference. The team will review your billing query."},
 {keys:["stock","available","availability","product"],answer:"For wholesale product availability, choose Product Enquiry or Stock Enquiry. Product supply and transactions are subject to applicable licences and approvals."},
 {keys:["login","otp","account","email"],answer:"Check that you entered the correct email and look in your spam folder. If your password reset email does not arrive, contact EMD on WhatsApp or call 8000540156."},
 {keys:["medical","dose","dosage","side effect","medicine advice"],answer:"This assistant cannot provide medical advice, dosage or treatment guidance. Please contact a qualified healthcare professional for medicine-related questions."}
];
function appendBotMessage(text,isUser=false){
 const node=document.createElement("div");node.className=isUser?"user-message":"bot-message";
 if(!isUser)node.innerHTML=text;else node.textContent=text;
 $("assistantMessages").append(node);$("assistantMessages").scrollTop=$("assistantMessages").scrollHeight;
}
function answerBot(question){
 const q=question.toLowerCase();const found=assistantReplies.find(item=>item.keys.some(key=>q.includes(key)));
 appendBotMessage(found?found.answer:"I can help with order, delivery, payment, returns, damaged or missing items, invoice and account questions. Please choose a category above or <a href='#create-ticket'>raise a support ticket ↗</a>. You can also call 8000540156 or WhatsApp 7357204736.");
}
$("assistantToggle").addEventListener("click",()=>{const open=$("assistantWidget").hidden;$("assistantWidget").hidden=!open;$("assistantToggle").setAttribute("aria-expanded",String(open));if(open)$("assistantInput").focus();});
$("assistantClose").addEventListener("click",()=>{$("assistantWidget").hidden=true;$("assistantToggle").setAttribute("aria-expanded","false");});
$("assistantForm").addEventListener("submit",e=>{e.preventDefault();const input=$("assistantInput");const q=input.value.trim();if(!q)return;appendBotMessage(q,true);input.value="";answerBot(q);});
document.querySelectorAll("[data-bot-question]").forEach(button=>button.addEventListener("click",()=>{const q=button.dataset.botQuestion;appendBotMessage(q,true);answerBot(q);}));
