import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const supabase=createClient("https://gedhpqkyofpkmdpclodr.supabase.co","sb_publishable_OB2c92m6se5IvhLoeRNeLg_-AV7Y_F-");
const $=id=>document.getElementById(id),loginView=$("loginView"),appView=$("appView");
let currentUser=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>v?new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";
function notice(message){const n=$("notice");n.textContent=message;n.hidden=false;setTimeout(()=>n.hidden=true,5000);}
function showApp(user){currentUser=user;loginView.hidden=true;appView.hidden=false;$("ownerEmail").textContent=user.email||"Authorised account";}
async function requireAdmin(){
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)return false;
 const {data:profile,error:profileError}=await supabase.from("profiles").select("role,email,full_name").eq("id",user.id).single();
 if(profileError||profile?.role!=="admin"){await supabase.auth.signOut();return false;}
 showApp(user);await loadOverview();return true;
}
let otpEmail="",otpTimer=null,otpSeconds=0;
function otpCountdown(){clearInterval(otpTimer);otpSeconds=60;const b=$("resendOtpButton");b.disabled=true;const tick=()=>{b.textContent=otpSeconds>0?("Resend OTP in "+otpSeconds+"s"):"Resend OTP";b.disabled=otpSeconds>0;if(otpSeconds<=0){clearInterval(otpTimer);return;}otpSeconds--;};tick();otpTimer=setInterval(tick,1000);}
async function sendLoginOtp(){
 const email=$("loginEmail").value.trim().toLowerCase(),btn=$("sendOtpButton"),err=$("loginError");
 if(!email)return;btn.disabled=true;btn.textContent="Sending OTP…";err.textContent="";
 try{
  const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
  if(error)throw error;otpEmail=email;$("otpSentTo").textContent="A verification code has been sent to "+email+". Check your inbox and spam folder.";$("emailStep").hidden=true;$("otpStep").hidden=false;$("loginOtp").focus();otpCountdown();
 }catch(error){err.textContent=error.message||"Could not send OTP. Please try again.";}
 finally{btn.disabled=false;btn.innerHTML='Send login OTP <span>→</span>';}
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();await sendLoginOtp();});
$("verifyOtpButton").addEventListener("click",async()=>{
 const btn=$("verifyOtpButton"),err=$("loginError"),token=$("loginOtp").value.trim();if(!token)return;
 btn.disabled=true;btn.textContent="Verifying…";err.textContent="";
 try{
  const {data,error}=await supabase.auth.verifyOtp({email:otpEmail,token,type:"email"});if(error)throw error;
  const {data:profile,error:pe}=await supabase.from("profiles").select("role").eq("id",data.user.id).single();
  if(pe||profile?.role!=="admin"){await supabase.auth.signOut();throw new Error("This account is not authorised for EMD Admin access.");}
  clearInterval(otpTimer);showApp(data.user);await loadOverview();
 }catch(error){err.textContent=error.message||"OTP verification failed. Request a new code.";}
 finally{btn.disabled=false;btn.innerHTML='Verify & open dashboard <span>→</span>';}
});
$("resendOtpButton").addEventListener("click",sendLoginOtp);
$("changeEmailButton").addEventListener("click",()=>{clearInterval(otpTimer);$("otpStep").hidden=true;$("emailStep").hidden=false;$("loginOtp").value="";$("loginError").textContent="";});
$("logoutButton").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;appView.hidden=true;loginView.hidden=false;$("otpStep").hidden=true;$("emailStep").hidden=false;});
async function count(table){const {count,error}=await supabase.from(table).select("*",{count:"exact",head:true});if(error)throw error;return count||0;}
async function loadOverview(){
 try{
  const [orders,pending,products,enquiries,recent]=await Promise.all([
   count("store_orders"),supabase.from("store_orders").select("id",{count:"exact",head:true}).in("order_status",["new","confirmed","processing","packed","out_for_delivery"]),
   count("products"),count("business_enquiries"),supabase.from("store_orders").select("id,order_number,customer_name,customer_phone,order_status,created_at").order("created_at",{ascending:false}).limit(7)
  ]);
  if(pending.error)throw pending.error;if(recent.error)throw recent.error;
  $("statOrders").textContent=orders;$("statPending").textContent=pending.count||0;$("statProducts").textContent=products;$("statEnquiries").textContent=enquiries;
  $("recentOrders").innerHTML=tableOrders(recent.data||[],true);
 }catch(e){notice("Could not load dashboard data: "+e.message);}
}
function tableOrders(rows,short=false){if(!rows.length)return '<div class="empty">No orders received yet.</div>';return '<table><thead><tr><th>Order reference</th><th>Customer</th><th>Status</th><th>Received</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><b>'+esc(r.order_number||r.id)+'</b></td><td>'+esc(r.customer_name||"—")+'<br>'+esc(r.customer_phone||"")+'</td><td><span class="pill">'+esc(r.order_status||"new")+'</span></td><td>'+date(r.created_at)+'</td></tr>').join("")+'</tbody></table>';}
const views=["overview","orders","products","enquiries","support"];
function switchView(name){if(!views.includes(name))return;document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===name+"View"));document.querySelectorAll(".nav-item").forEach(v=>v.classList.toggle("active",v.dataset.view===name));$("pageTitle").textContent=({overview:"Overview",orders:"Orders",products:"Products",enquiries:"Business enquiries",support:"Support & complaints"})[name];if(name!=="overview")loadSection(name);}
$("sideNav").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)switchView(b.dataset.view);});
document.addEventListener("click",e=>{const b=e.target.closest("[data-goto]");if(b)switchView(b.dataset.goto);const refresh=e.target.closest("[data-refresh]");if(refresh)loadSection(refresh.dataset.refresh);});
$("refreshOverview").addEventListener("click",loadOverview);
async function loadSection(name){
 const target={orders:"ordersTable",products:"productsTable",enquiries:"enquiriesTable",support:"supportTable"}[name];if(!target)return;$(target).innerHTML='<div class="loading">Loading records…</div>';
 const configs={
  orders:{table:"store_orders",select:"id,order_number,customer_name,customer_phone,delivery_address,order_status,created_at",order:"created_at"},
  products:{table:"products",select:"id,sku,name,category,brand,stock_qty,status,created_at",order:"name"},
  enquiries:{table:"business_enquiries",select:"id,enquiry_number,business_name,contact_name,phone,city,enquiry_type,status,created_at",order:"created_at"},
  support:{table:"support_requests",select:"id,reference_number,request_type,name,phone,subject,status,created_at",order:"created_at"}
 };
 const c=configs[name];const {data,error}=await supabase.from(c.table).select(c.select).order(c.order,{ascending:false}).limit(100);
 if(error){$(target).innerHTML='<div class="empty">Unable to load records: '+esc(error.message)+'</div>';return;}
 if(name==="orders")$(target).innerHTML=renderEditable(data,["reference","customer","phone","status","received"],"order_status");
 if(name==="products")$(target).innerHTML=renderProducts(data);
 if(name==="enquiries")$(target).innerHTML=renderEditable(data,["reference","business / contact","phone","type","status","received"],"status");
 if(name==="support")$(target).innerHTML=renderEditable(data,["reference","type","name / subject","phone","status","received"],"status");
}
function statusOptions(type,current,table){const opts=table==="store_orders"?["new","reviewing","confirmed","processing","packed","out_for_delivery","delivered","rejected","cancelled"]:table==="business_enquiries"?["new","contacted","in_progress","converted","closed"]:["new","reviewing","resolved","closed"];return '<select class="status-select" data-status-select>'+opts.map(x=>'<option '+(x===current?'selected':'')+' value="'+x+'">'+x.replaceAll("_"," ")+'</option>').join("")+'</select>';}
function renderEditable(rows,headers,type){if(!rows.length)return '<div class="empty">No records found.</div>';return '<table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join("")+'<th>Action</th></tr></thead><tbody>'+rows.map(r=>{const ref=r.order_number||r.enquiry_number||r.reference_number||r.id;let cells;if(type==="order_status")cells=[ref,r.customer_name,r.customer_phone,r.order_status,date(r.created_at)];else if(r.business_name!==undefined)cells=[ref,(r.business_name+" / "+(r.contact_name||"")),r.phone,r.enquiry_type,r.status,date(r.created_at)];else cells=[ref,r.request_type,(r.name+" / "+(r.subject||"")),r.phone,r.status,date(r.created_at)];return '<tr>'+cells.map(x=>'<td>'+esc(x??"—")+'</td>').join("")+'<td><div class="toolbar-actions">'+statusOptions(type,r[type]||"new",type==="order_status"?"store_orders":r.business_name!==undefined?"business_enquiries":"support_requests")+'<button class="save-status" data-save-status data-table="'+(type==="order_status"?"store_orders":r.business_name!==undefined?"business_enquiries":"support_requests")+'" data-id="'+esc(r.id)+'" data-field="'+type+'">Save</button></div></td></tr>';}).join("")+'</tbody></table>';}
function renderProducts(rows){if(!rows.length)return '<div class="empty">No products in the catalogue yet. Add your first product above.</div>';return '<table><thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Brand</th><th>Stock</th><th>Visibility</th></tr></thead><tbody>'+rows.map(p=>'<tr><td><b>'+esc(p.sku)+'</b></td><td>'+esc(p.name)+'</td><td>'+esc(p.category||"—")+'</td><td>'+esc(p.brand||"—")+'</td><td>'+esc(p.stock_qty??0)+'</td><td><span class="pill">'+esc(p.status)+'</span></td></tr>').join("")+'</tbody></table>';}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-save-status]");if(!b)return;const select=b.parentElement.querySelector("[data-status-select]");b.disabled=true;b.textContent="Saving…";try{const {error}=await supabase.from(b.dataset.table).update({[b.dataset.field]:select.value,updated_at:new Date().toISOString()}).eq("id",b.dataset.id);if(error)throw error;notice("Status updated successfully.");const current=views.find(v=>$(v+"View")?.classList.contains("active"));if(current)loadSection(current);loadOverview();}catch(err){notice("Update failed: "+err.message);b.disabled=false;b.textContent="Save";}});
$("showProductForm").addEventListener("click",()=>{$("productForm").hidden=false;$("productForm").scrollIntoView({behavior:"smooth",block:"center"});});
$("cancelProductForm").addEventListener("click",()=>{$("productForm").reset();$("productForm").hidden=true;});
$("productForm").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]'),d=Object.fromEntries(new FormData(form).entries());button.disabled=true;button.textContent="Saving…";try{const {error}=await supabase.from("products").insert({name:d.name.trim(),sku:d.sku.trim(),category:d.category||null,brand:d.brand||null,pack_size:d.pack_size||null,description:d.description||null,stock_qty:Number(d.stock_qty)||0,status:"draft"});if(error)throw error;form.reset();form.hidden=true;notice("Product saved as draft. Publish it only after checking its details and required approvals.");await loadSection("products");await loadOverview();}catch(err){notice("Product could not be saved: "+err.message);}finally{button.disabled=false;button.textContent="Save product";}});
(async()=>{await requireAdmin();})();
