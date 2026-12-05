import { supabase } from "./supabase-client.js";
const $=id=>document.getElementById(id);
let adminUser=null,allProducts=[];
const statuses={new:"New",reviewing:"Reviewing",confirmed:"Confirmed",processing:"Processing",packed:"Packed",out_for_delivery:"Out for delivery",delivered:"Delivered",rejected:"Rejected",cancelled:"Cancelled",contacted:"Contacted",in_progress:"In progress",converted:"Converted",closed:"Closed",resolved:"Resolved"};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function date(v){return v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";}
function showLogin(){ $("loginScreen").hidden=false;$("dashboard").hidden=true;}
function showDashboard(){ $("loginScreen").hidden=true;$("dashboard").hidden=false;$("adminEmail").textContent=adminUser.email||"";refreshAll();}
async function authorised(user){const {data,error}=await supabase.from("profiles").select("role,full_name").eq("id",user.id).single();if(error||data?.role!=="admin")return false;return true;}
let pendingEmail="",otpMode="login",otpTimerInterval=null,otpExpiresAt=0,resendAvailableAt=0;
function formatCountdown(ms){const total=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(total/60)).padStart(2,"0")+":"+String(total%60).padStart(2,"0");}
function stopOtpTimers(){if(otpTimerInterval){clearInterval(otpTimerInterval);otpTimerInterval=null;}}
function startOtpTimers(){
  stopOtpTimers();
  otpExpiresAt=Date.now()+600000;
  resendAvailableAt=Date.now()+60000;
  $("verifyOtpButton").disabled=false;
  $("resendOtpButton").disabled=true;
  $("resendOtpButton").textContent="Resend OTP (01:00)";
  const tick=()=>{
    const now=Date.now(),expiryLeft=otpExpiresAt-now,resendLeft=resendAvailableAt-now;
    $("otpExpiryTimer").textContent=formatCountdown(expiryLeft);
    $("otpResendTimer").textContent=formatCountdown(resendLeft);
    $("resendOtpButton").disabled=resendLeft>0;
    $("resendOtpButton").textContent=resendLeft>0?"Resend OTP ("+formatCountdown(resendLeft)+")":"Resend OTP";
    if(expiryLeft<=0){
      $("verifyOtpButton").disabled=true;
      $("otpError").textContent="OTP expire ho gaya. Naya OTP mangwane ke liye Resend OTP dabao.";
      $("otpMessage").textContent="";
    }
    if(expiryLeft<=0 && resendLeft<=0) stopOtpTimers();
  };
  tick();
  otpTimerInterval=setInterval(tick,250);
}
function showAuthPanel(panel){$("loginForm").hidden=panel!=="login";$("otpForm").hidden=panel!=="otp";$("passwordResetForm").hidden=panel!=="reset";}
async function sendAdminOtp(email,mode){
  pendingEmail=email;otpMode=mode;
  $("otpEmailLabel").textContent=email;
  $("otpMessage").textContent=mode==="reset"?"Sending password reset OTP…":"Sending 6-digit login OTP…";
  $("otpError").textContent="";
  showAuthPanel("otp");
  $("verifyOtpButton").disabled=true;
  $("resendOtpButton").disabled=true;
  try{
    const {error}=mode==="reset"
      ?await supabase.auth.resetPasswordForEmail(email,{redirectTo:"https://emdpharma.vercel.app/admin.html"})
      :await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:"https://emdpharma.vercel.app/admin.html"}});
    if(error)throw error;
    if(mode==="reset"){
      stopOtpTimers();
      showAuthPanel("login");
      $("resetMessage").textContent="Password reset link bhej diya gaya hai. Email kholkar Reset Password button par click karo. OTP yahan enter mat karo. Latest email ka link hi use karo.";
      return true;
    }
    $("otpMessage").textContent="Login OTP sent. Inbox/Spam check karo.";
    $("otpForm").elements.token.value="";
    startOtpTimers();
    return true;
  }catch(error){
    stopOtpTimers();otpExpiresAt=0;resendAvailableAt=Date.now()+60000;
    $("otpError").textContent="OTP send nahi hua: "+(error.message||"Network error. 60 seconds baad try karo.");
    $("otpMessage").textContent="";
    $("verifyOtpButton").disabled=true;
    $("resendOtpButton").disabled=true;
    return false;
  }
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());const b=$("loginButton");b.disabled=true;$("loginError").textContent="Password checking…";try{const {data,error}=await supabase.auth.signInWithPassword({email:d.email.trim(),password:d.password});if(error)throw error;if(!await authorised(data.user)){await supabase.auth.signOut({scope:"local"});throw new Error("This Gmail account is not authorised as an EMD administrator.");}await supabase.auth.signOut({scope:"local"});$("loginError").textContent="";await sendAdminOtp(d.email.trim(),"login");}catch(error){$("loginError").textContent=error.message||"Login failed. Internet connection check karke dobara try karo.";}finally{b.disabled=false;}});
let resetCooldownTimer=null;
let resetCooldownUntil=Number(sessionStorage.getItem("emdResetCooldownUntil")||0);
function applyResetCooldown(){
  const b=$("forgotPassword");
  if(resetCooldownTimer){clearInterval(resetCooldownTimer);resetCooldownTimer=null;}
  const tick=()=>{
    const left=resetCooldownUntil-Date.now();
    if(left<=0){b.disabled=false;b.textContent="Forgot password? Send reset link";resetCooldownUntil=0;sessionStorage.removeItem("emdResetCooldownUntil");if(resetCooldownTimer){clearInterval(resetCooldownTimer);resetCooldownTimer=null;}return;}
    b.disabled=true;b.textContent="Resend available in "+formatCountdown(left);
  };
  tick();if(resetCooldownUntil>Date.now())resetCooldownTimer=setInterval(tick,500);
}
applyResetCooldown();
$("forgotPassword").addEventListener("click",async()=>{
  const email=$("loginForm").elements.email.value.trim();
  if(!email){$("resetMessage").textContent="Pehle Gmail address bharo.";$("loginForm").elements.email.focus();return;}
  if(resetCooldownUntil>Date.now()){applyResetCooldown();return;}
  const b=$("forgotPassword");b.disabled=true;
  try{
    await supabase.auth.signOut({scope:"local"});
    $("resetMessage").textContent="";
    const sent=await sendAdminOtp(email,"reset");
    if(sent){resetCooldownUntil=Date.now()+60000;sessionStorage.setItem("emdResetCooldownUntil",String(resetCooldownUntil));applyResetCooldown();}
    else{b.disabled=false;b.textContent="Forgot password? Send reset link";}
  }catch(error){$("resetMessage").textContent=error.message||"Request failed. Dobara try karo.";b.disabled=false;b.textContent="Forgot password? Send reset OTP";}
});
$("otpForm").addEventListener("submit",async e=>{e.preventDefault();const token=e.currentTarget.elements.token.value.trim();if(!otpExpiresAt||Date.now()>=otpExpiresAt){$("otpError").textContent="OTP expire ho gaya. Resend OTP par click karo.";$("verifyOtpButton").disabled=true;return;}const b=$("verifyOtpButton");b.disabled=true;$("otpError").textContent="";$("otpMessage").textContent="OTP verify ho raha hai…";try{const {data,error}=await supabase.auth.verifyOtp({email:pendingEmail,token,type:otpMode==="reset"?"recovery":"email"});if(error)throw error;if(!data.user||!await authorised(data.user)){await supabase.auth.signOut({scope:"local"});throw new Error("This email is not authorised for EMD Admin.");}stopOtpTimers();if(otpMode==="reset"){showAuthPanel("reset");$("passwordResetMessage").textContent="Email verified. Ab naya password set karo.";}else{adminUser=data.user;showDashboard();}}catch(error){$("otpError").textContent=error.message||"OTP verify nahi hua. Dobara try karo.";$("otpMessage").textContent="";b.disabled=Date.now()>=otpExpiresAt;}});
$("resendOtpButton").addEventListener("click",async()=>{
  const b=$("resendOtpButton");
  if(Date.now()<resendAvailableAt||!pendingEmail)return;
  b.disabled=true;$("verifyOtpButton").disabled=true;
  $("otpMessage").textContent=otpMode==="reset"?"Sending a fresh reset link…":"Sending a fresh OTP…";$("otpError").textContent="";
  try{
    const {error}=otpMode==="reset"
      ?await supabase.auth.resetPasswordForEmail(pendingEmail,{redirectTo:"https://emdpharma.vercel.app/admin.html"})
      :await supabase.auth.signInWithOtp({email:pendingEmail,options:{shouldCreateUser:false,emailRedirectTo:"https://emdpharma.vercel.app/admin.html"}});
    if(error)throw error;
    $("otpMessage").textContent="New OTP sent. Purana code ab use mat karo.";
    $("otpForm").elements.token.value="";
    startOtpTimers();
    if(otpMode==="reset"){resetCooldownUntil=Date.now()+60000;sessionStorage.setItem("emdResetCooldownUntil",String(resetCooldownUntil));applyResetCooldown();}
  }catch(error){
    $("otpMessage").textContent="";
    $("otpError").textContent="OTP resend nahi hua: "+(error.message||"60 seconds baad dobara try karo.");
    resendAvailableAt=Date.now()+60000;b.disabled=true;
  }
});
$("backToLogin").addEventListener("click",async()=>{try{await supabase.auth.signOut({scope:"local"});}catch(error){console.warn(error);}stopOtpTimers();showAuthPanel("login");$("otpForm").reset();});
$("passwordResetForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,p=f.elements.password.value,c=f.elements.confirmPassword.value,b=$("saveNewPassword");$("passwordResetError").textContent="";$("passwordResetMessage").textContent="";if(p.length<8){$("passwordResetError").textContent="Password kam se kam 8 characters ka hona chahiye.";return;}if(p!==c){$("passwordResetError").textContent="Dono password match nahi karte.";return;}b.disabled=true;try{const {error}=await supabase.auth.updateUser({password:p});if(error)throw error;$("passwordResetMessage").textContent="Password successfully update ho gaya. Ab naye password se login karo.";f.reset();await supabase.auth.signOut({scope:"local"});showAuthPanel("login");$("resetMessage").textContent="Password update ho gaya. Naye password se sign in karo.";}catch(error){$("passwordResetError").textContent=error.message||"Password update nahi hua. Dobara try karo.";}finally{b.disabled=false;}});
$("logoutButton").addEventListener("click",async()=>{await supabase.auth.signOut();adminUser=null;showLogin();});
async function verifySession(){const {data}=await supabase.auth.getSession();if(data.session&&await authorised(data.session.user)){adminUser=data.session.user;showDashboard();}else showLogin();}
function setTab(tab){document.querySelectorAll(".tab-panel").forEach(p=>p.hidden=true);$(tab+"Tab").hidden=false;document.querySelectorAll(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));$("pageTitle").textContent=({overview:"Overview",orders:"Store order requests",enquiries:"Business enquiries",support:"Support desk",products:"Product catalogue",settings:"Store settings"})[tab];}
document.querySelectorAll(".side-link").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.go)));
async function count(table){const {count,error}=await supabase.from(table).select("*",{count:"exact",head:true});if(error)throw error;return count||0;}
async function refreshMetrics(){const [o,e,s,p]=await Promise.all([count("store_orders"),count("business_enquiries"),count("support_requests"),count("products")]);$("metricOrders").textContent=o;$("metricEnquiries").textContent=e;$("metricSupport").textContent=s;$("metricProducts").textContent=p;$("navOrders").textContent=o;$("navEnquiries").textContent=e;}
function table(headers,rows){if(!rows.length)return '<div class="empty-table">No records yet.</div>';return '<table class="data-table"><thead><tr>'+headers.map(h=>"<th>"+h+"</th>").join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table>';}
async function loadOrders(target="ordersTable",limit=100){const {data,error}=await supabase.from("store_orders").select("*").order("created_at",{ascending:false}).limit(limit);if(error){$(target).textContent=error.message;return;}const rows=(data||[]).map(o=>'<tr><td><strong>'+esc(o.order_number)+'</strong><small>'+date(o.created_at)+'</small></td><td><strong>'+esc(o.customer_name)+'</strong><small>'+esc(o.customer_phone)+' · '+esc(o.delivery_address)+'</small></td><td><small>'+((o.items_json||[]).map(i=>esc(i.sku)+" × "+esc(i.quantity)).join("<br>")||"No item details")+'</small></td><td><select class="status-select" data-order="'+o.id+'">'+["new","reviewing","confirmed","processing","packed","out_for_delivery","delivered","rejected","cancelled"].map(s=>'<option value="'+s+'" '+(o.order_status===s?"selected":"")+'>'+statuses[s]+'</option>').join("")+'</select></td></tr>');$(target).innerHTML=table(["Reference / Date","Customer","Items","Status"],rows);}
async function loadEnquiries(target="enquiriesTable",limit=100){const {data,error}=await supabase.from("business_enquiries").select("*").order("created_at",{ascending:false}).limit(limit);if(error){$(target).textContent=error.message;return;}const rows=(data||[]).map(x=>'<tr><td><strong>'+esc(x.enquiry_number)+'</strong><small>'+date(x.created_at)+'</small></td><td><strong>'+esc(x.business_name)+'</strong><small>'+esc(x.contact_name)+' · '+esc(x.phone)+'</small></td><td><strong>'+esc(x.enquiry_type)+'</strong><small>'+esc(x.city)+' · '+esc(x.message)+'</small></td><td><select class="status-select" data-enquiry="'+x.id+'">'+["new","contacted","in_progress","converted","closed"].map(s=>'<option value="'+s+'" '+(x.status===s?"selected":"")+'>'+statuses[s]+'</option>').join("")+'</select></td></tr>');$(target).innerHTML=table(["Reference / Date","Business","Enquiry details","Status"],rows);}
async function loadSupport(){const {data,error}=await supabase.from("support_requests").select("*").order("created_at",{ascending:false}).limit(100);if(error){$("supportTable").textContent=error.message;return;}const rows=(data||[]).map(x=>'<tr><td><strong>'+esc(x.reference_number)+'</strong><small>'+date(x.created_at)+'</small></td><td><strong>'+esc(x.request_type.replace("_"," "))+'</strong><small>'+esc(x.name)+' · '+esc(x.phone)+'</small></td><td>'+esc(x.subject)+'<small>'+esc(x.details)+'</small></td><td><select class="status-select" data-support="'+x.id+'">'+["new","reviewing","resolved","closed"].map(s=>'<option value="'+s+'" '+(x.status===s?"selected":"")+'>'+statuses[s]+'</option>').join("")+'</select></td></tr>');$("supportTable").innerHTML=table(["Reference / Date","Type / Contact","Details","Status"],rows);}
async function loadProducts(){const {data,error}=await supabase.from("products").select("*").order("created_at",{ascending:false});if(error){$("productsTable").textContent=error.message;return;}allProducts=data||[];renderProductsTable();}
function renderProductsTable(){const q=$("productFilter").value.trim().toLowerCase(),rows=allProducts.filter(p=>(p.name+" "+p.sku+" "+p.category).toLowerCase().includes(q)).map(p=>{const url=p.image_path?( /^https?:\/\//i.test(p.image_path)?p.image_path:supabase.storage.from("product-images").getPublicUrl(p.image_path).data.publicUrl):"";return '<tr><td>'+(url?'<img class="product-thumb" src="'+url+'" alt="">':'—')+'</td><td><strong>'+esc(p.name)+'</strong><small>SKU '+esc(p.sku)+' · '+esc(p.category)+'</small></td><td>'+esc(p.stock_qty)+'</td><td>'+esc(p.status)+'</td><td><button class="row-action" data-edit="'+p.id+'">Edit</button><button class="row-action" data-delete="'+p.id+'">Delete</button></td></tr>';});$("productsTable").innerHTML=table(["Image","Product","Stock","Status","Actions"],rows);}
async function refreshAll(){try{await refreshMetrics();await Promise.all([loadOrders("recentOrders",5),loadEnquiries("recentEnquiries",5),loadOrders(),loadEnquiries(),loadSupport(),loadProducts(),loadSettings()]);}catch(e){console.error(e);}}
async function loadSettings(){const {data,error}=await supabase.from("store_settings").select("*").eq("id",true).single();if(error){$("settingsMessage").textContent=error.message;return;}const f=$("settingsForm");f.elements.store_mode.value=data.store_mode;f.elements.license_verified.checked=data.license_verified;}
document.body.addEventListener("change",async e=>{const t=e.target;if(t.matches("[data-order]")){const {error}=await supabase.from("store_orders").update({order_status:t.value,updated_at:new Date().toISOString()}).eq("id",t.dataset.order);if(error)alert(error.message);else refreshMetrics();}if(t.matches("[data-enquiry]")){const {error}=await supabase.from("business_enquiries").update({status:t.value,updated_at:new Date().toISOString()}).eq("id",t.dataset.enquiry);if(error)alert(error.message);}if(t.matches("[data-support]")){const {error}=await supabase.from("support_requests").update({status:t.value,updated_at:new Date().toISOString()}).eq("id",t.dataset.support);if(error)alert(error.message);}});
$("refreshOrders").addEventListener("click",()=>loadOrders());$("refreshEnquiries").addEventListener("click",()=>loadEnquiries());$("refreshSupport").addEventListener("click",loadSupport);$("productFilter").addEventListener("input",renderProductsTable);
$("productForm").elements.image.addEventListener("change",e=>{const file=e.target.files[0];$("imagePreview").innerHTML=file?'<img src="'+URL.createObjectURL(file)+'" alt="Preview">':"Product image preview";});
$("resetProduct").addEventListener("click",resetProductForm);
function resetProductForm(){const f=$("productForm");f.reset();f.elements.id.value="";f.elements.stock_qty.value="0";f.elements.status.value="draft";$("productFormTitle").textContent="Add a product";$("imagePreview").textContent="Product image preview";}
function fillProduct(p){const f=$("productForm");for(const k of ["id","name","sku","category","brand","pack_size","description","stock_qty","status"])f.elements[k].value=p[k]??"";f.elements.mrp.value=p.pricing?.mrp??"";f.elements.purchase_rate.value=p.pricing?.purchase_rate??"";f.elements.selling_rate.value=p.pricing?.selling_rate??"";if(p.image_path){const url=/^https?:\/\//i.test(p.image_path)?p.image_path:supabase.storage.from("product-images").getPublicUrl(p.image_path).data.publicUrl;$("imagePreview").innerHTML='<img src="'+url+'" alt="Current product image">';}else $("imagePreview").textContent="Product image preview";$("productFormTitle").textContent="Edit "+p.sku;}
$("productsTable").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit){const p=allProducts.find(x=>x.id===edit.dataset.edit);if(!p)return;const {data:pricing}=await supabase.from("product_pricing").select("*").eq("product_id",p.id).maybeSingle();fillProduct({...p,pricing});window.scrollTo({top:0,behavior:"smooth"});}if(del){const p=allProducts.find(x=>x.id===del.dataset.delete);if(!p||!confirm("Delete product "+p.sku+"?"))return;const {error}=await supabase.from("products").delete().eq("id",p.id);if(error)alert(error.message);else{await loadProducts();await refreshMetrics();}}});
$("productForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f).entries()),id=d.id||crypto.randomUUID();$("saveProduct").disabled=true;$("productMessage").textContent="Saving…";try{let imagePath=null;const existing=allProducts.find(p=>p.id===id);imagePath=existing?.image_path||null;const file=f.elements.image.files[0];if(file){if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)throw new Error("Use JPG, PNG or WebP under 5 MB.");const ext=file.name.split(".").pop().toLowerCase(),path=d.sku.toUpperCase().replace(/[^A-Z0-9_-]/g,"-")+"/"+Date.now()+"."+ext;const {error:upErr}=await supabase.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(upErr)throw upErr;imagePath=path;}const row={id,sku:d.sku.trim().toUpperCase(),name:d.name.trim(),category:d.category||"General",brand:d.brand||"",pack_size:d.pack_size||"",description:d.description||"",stock_qty:Number(d.stock_qty||0),status:d.status,image_path:imagePath,created_by:adminUser.id,updated_at:new Date().toISOString()};const {error}=await supabase.from("products").upsert(row);if(error)throw error;const pricing={product_id:id,mrp:d.mrp?Number(d.mrp):null,purchase_rate:d.purchase_rate?Number(d.purchase_rate):null,selling_rate:d.selling_rate?Number(d.selling_rate):null,updated_at:new Date().toISOString()};const {error:priceError}=await supabase.from("product_pricing").upsert(pricing);if(priceError)throw priceError;$("productMessage").textContent="Product saved successfully.";resetProductForm();await loadProducts();await refreshMetrics();}catch(err){$("productMessage").textContent=err.message||"Could not save product.";}finally{$("saveProduct").disabled=false;}});
$("settingsForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,verified=f.elements.license_verified.checked;let mode=f.elements.store_mode.value;if(mode==="live"&&!verified){$("settingsMessage").textContent="Live mode is blocked until you confirm required licences and approvals.";return;}const {error}=await supabase.from("store_settings").update({store_mode:mode,license_verified:verified,updated_at:new Date().toISOString()}).eq("id",true);$("settingsMessage").textContent=error?error.message:"Store settings saved.";});
let recoveryUiShown=false;
async function showPasswordRecovery(session){
  if(recoveryUiShown)return;
  if(!session?.user)return;
  const ok=await authorised(session.user);
  if(!ok){await supabase.auth.signOut({scope:"local"});showLogin();showAuthPanel("login");$("loginError").textContent="This Gmail account is not authorised for EMD Admin.";return;}
  recoveryUiShown=true;
  adminUser=session.user;
  showLogin();
  showAuthPanel("reset");
  $("passwordResetMessage").textContent="Email verified. Ab naya password set karo.";
}
supabase.auth.onAuthStateChange((event,session)=>{
  if(event==="PASSWORD_RECOVERY"){
    // Defer profile lookup until Supabase finishes its auth callback.
    setTimeout(()=>showPasswordRecovery(session),0);
  }
});
async function bootAdminAuth(){
  const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
  const query=new URLSearchParams(window.location.search);
  const callbackType=hash.get("type")||query.get("type")||"";
  const hasRecoveryTokens=callbackType==="recovery"||(hash.has("access_token")&&hash.get("type")==="recovery");
  const {data,error}=await supabase.auth.getSession();
  if(error)console.error("Auth session check:",error);
  if(hasRecoveryTokens&&data.session){
    await showPasswordRecovery(data.session);
    return;
  }
  if(data.session&&await authorised(data.session.user)){
    adminUser=data.session.user;
    if(callbackType==="email"||callbackType==="magiclink"){showDashboard();return;}
    await supabase.auth.signOut({scope:"local"});
  }
  adminUser=null;
  showLogin();
  showAuthPanel("login");
}
bootAdminAuth();
