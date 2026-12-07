import { supabase } from "./supabase-client.js";
const $=id=>document.getElementById(id);
const setMessage=(message,type="")=>{const el=$("supportMessage");el.textContent=message;el.className="support-message "+type;};
const categories={order_help:"Order Help",delivery_help:"Delivery Help",payment_help:"Payment Help",return_exchange:"Return & Exchange",damaged_product:"Damaged Product",missing_items:"Missing Items",wrong_product:"Wrong Product",product_enquiry:"Product Enquiry",stock_enquiry:"Stock Enquiry",billing_help:"Invoice & GST",account_help:"Account Help",login_help:"Login & OTP",business_enquiry:"Business Enquiry",general_support:"Other Support"};
let pendingEmail="";
let currentUser=null;
$("supportYear").textContent=new Date().getFullYear();

$("sendOtpForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
 pendingEmail=String(new FormData(form).get("email")).trim().toLowerCase();
 const btn=form.querySelector("button");btn.disabled=true;btn.textContent="Sending OTP…";setMessage("");
 try{
  const {error}=await supabase.auth.signInWithOtp({email:pendingEmail,options:{shouldCreateUser:true}});
  if(error)throw error;
  $("sendOtpForm").hidden=true;$("verifyOtpForm").hidden=false;
  setMessage("A verification code has been sent to "+pendingEmail+". Check your inbox and spam folder.","success");
 }catch(err){setMessage(err.message||"Could not send OTP. Please try again.");}
 finally{btn.disabled=false;btn.textContent="Send Login OTP →";}
});
$("backToEmail").addEventListener("click",()=>{$("verifyOtpForm").hidden=true;$("sendOtpForm").hidden=false;setMessage("");});
$("verifyOtpForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
 const token=String(new FormData(form).get("token")).trim();const btn=form.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Verifying…";
 try{
  const {data,error}=await supabase.auth.verifyOtp({email:pendingEmail,token,type:"email"});
  if(error)throw error;currentUser=data.user;await showTicketPanel();
 }catch(err){setMessage(err.message||"OTP verification failed. Please check the code.");}
 finally{btn.disabled=false;btn.textContent="Verify & Login →";}
});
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
$("signOut").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;$("ticketPanel").hidden=true;$("authPanel").hidden=false;$("sendOtpForm").hidden=false;$("verifyOtpForm").hidden=true;$("ticketSuccess").hidden=true;setMessage("You have signed out.","success");});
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
