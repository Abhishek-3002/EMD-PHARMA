import { supabase } from "./supabase-client.js";
import { CIPLA_PRODUCTS } from "./cipla-products.js";
const $=id=>document.getElementById(id);
let products=[],cart=new Map(),storeMode="enquiry_only",confirmationTimer=null,confirmationTab=null,confirmationUrl="";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(t){const el=$("storeToast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800);}
function showOrderConfirmation(orderNo,url){confirmationUrl=url;$("confirmationOrderNo").textContent=orderNo;$("orderConfirmation").hidden=false;document.body.classList.add("confirmation-open");let left=5;$("confirmationCountdown").textContent="WhatsApp will open in "+left+" seconds…";clearInterval(confirmationTimer);confirmationTimer=setInterval(()=>{left--;if(left>0){$("confirmationCountdown").textContent="WhatsApp will open in "+left+" seconds…";return;}clearInterval(confirmationTimer);openOrderWhatsApp();},1000);}
function openOrderWhatsApp(){clearInterval(confirmationTimer);if(!confirmationUrl)return;if(confirmationTab&&!confirmationTab.closed){confirmationTab.location.href=confirmationUrl;confirmationTab=null;$("orderConfirmation").hidden=true;document.body.classList.remove("confirmation-open");}else{window.location.href=confirmationUrl;}}
function closeOrderConfirmation(){clearInterval(confirmationTimer);if(confirmationTab&&!confirmationTab.closed)confirmationTab.close();confirmationTab=null;$("orderConfirmation").hidden=true;document.body.classList.remove("confirmation-open");}
$("confirmationWhatsApp").addEventListener("click",openOrderWhatsApp);
$("confirmationClose").addEventListener("click",closeOrderConfirmation);

function filtered(){const q=$("productSearch").value.trim().toLowerCase(),cat=$("categoryFilter").value;return products.filter(p=>(!cat||p.category===cat)&&(!q||[p.name,p.sku,p.description,p.brand,p.molecule].join(" ").toLowerCase().includes(q)));}
function renderProducts(){
 const grid=$("productGrid"),rows=filtered();
 $("catalogueCount").textContent=products.length+" product references · "+new Set(products.map(p=>p.category)).size+" categories";
 if(!rows.length){grid.innerHTML='<div class="empty-state">No matching product found. Try another brand, molecule or category.</div>';return;}
 grid.innerHTML=rows.map(p=>{
  const count=cart.get(String(p.id))?.quantity||0;
  return '<article class="product-card"><div class="product-info"><div class="product-meta"><span>'+esc(p.category||"General")+'</span><span>'+esc(p.sku||"Cipla reference")+'</span></div><h3>'+esc(p.name)+'</h3><p class="product-molecule">'+esc(p.molecule||p.description||"Molecule details to be confirmed")+'</p><div class="product-pack"><span>Dosage form</span><strong>'+esc(p.dosage_form||p.pack_size||"To confirm")+'</strong></div><div class="product-price-note">Price & stock: Confirm with EMD team</div><div class="product-actions"><button class="add-button" data-add="'+esc(p.id)+'">＋ Add to chart'+(count?" · "+count:"")+'</button><button class="order-now-button" data-order-now="'+esc(p.id)+'">Order Now ↗</button></div></div></article>';
 }).join("");
}
function renderCart(){
 const count=[...cart.values()].reduce((s,x)=>s+x.quantity,0);$("cartCount").textContent=count;
 const rows=[...cart.values()];
 $("cartItems").innerHTML=rows.length?rows.map(x=>'<div class="cart-row"><div><strong>'+esc(x.name)+'</strong><small>'+esc(x.sku)+' · '+esc(x.dosage_form||"")+'</small><small>'+esc(x.molecule||"")+'</small></div><div class="quantity-control"><button type="button" data-dec="'+esc(x.id)+'" aria-label="Decrease quantity">−</button><span>'+x.quantity+'</span><button type="button" data-inc="'+esc(x.id)+'" aria-label="Increase quantity">+</button></div></div>').join(""):'<p class="empty-cart">Your chart is empty. Add products from the catalogue.</p>';
 renderProducts();
}
function setCart(open){$("cartPanel").classList.toggle("open",open);$("cartBackdrop").classList.toggle("open",open);$("cartPanel").setAttribute("aria-hidden",String(!open));}
function cartItem(p){return {id:String(p.id),product_id:String(p.id).startsWith("cipla-")?null:p.id,sku:p.sku||"",name:p.name,molecule:p.molecule||p.description||"",dosage_form:p.dosage_form||p.pack_size||"",category:p.category||"",quantity:1,source:p.source||"EMD catalogue"};}
async function load(){
 const [db,settings]=await Promise.all([
  supabase.rpc("get_public_store_catalog"),
  supabase.from("store_settings").select("store_mode,license_verified").eq("id",true).single()
 ]);
 const databaseProducts=!db.error&&Array.isArray(db.data)?db.data:[];
 if(db.error)console.warn("Database product catalogue unavailable; showing public reference catalogue.",db.error);
 storeMode=settings.data?.store_mode||"enquiry_only";
 const normalized=CIPLA_PRODUCTS.map(p=>({...p,molecule:p.molecule||p.description,dosage_form:p.dosage_form||p.pack_size}));
 const dbNames=new Set(databaseProducts.map(p=>String(p.name||"").trim().toLowerCase()));
 products=[...databaseProducts.map(p=>({...p,molecule:p.molecule||p.description||"",dosage_form:p.dosage_form||p.pack_size||"",source:"EMD catalogue"})),...normalized.filter(p=>!dbNames.has(String(p.name).trim().toLowerCase()))];
 products.sort((a,b)=>String(a.category).localeCompare(String(b.category))||String(a.name).localeCompare(String(b.name)));
 $("storeNotice").innerHTML="<strong>Reference catalogue</strong><span>Cipla brand names and molecule details are shown as published reference information. This does not imply EMD stock, Cipla authorisation or an active supply arrangement. All submissions are availability enquiries only; licence eligibility, prescription requirements, batch MRP and supply must be verified separately.</span>";
 const cats=[...new Set(products.map(x=>x.category).filter(Boolean))].sort();
 $("categoryFilter").innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");
 renderProducts();
}
$("productSearch").addEventListener("input",renderProducts);
$("categoryFilter").addEventListener("change",renderProducts);
$("productGrid").addEventListener("click",e=>{
 const add=e.target.closest("[data-add]"),now=e.target.closest("[data-order-now]");
 if(!add&&!now)return;
 const id=(add||now).dataset.add||(add||now).dataset.orderNow;
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 if(now){cart.clear();cart.set(String(p.id),cartItem(p));renderCart();setCart(true);toast("Quick request selected: "+p.name);return;}
 const old=cart.get(String(p.id))||cartItem(p);if(old.quantity>0&&cart.has(String(p.id)))old.quantity++;cart.set(String(p.id),old);renderCart();toast(p.name+" added to order chart");
});
$("cartItems").addEventListener("click",e=>{
 const inc=e.target.closest("[data-inc]"),dec=e.target.closest("[data-dec]");
 if(inc){const x=cart.get(inc.dataset.inc);if(x)x.quantity++;}
 if(dec){const x=cart.get(dec.dataset.dec);if(x){x.quantity--;if(x.quantity<=0)cart.delete(x.id);}}
 renderCart();
});
$("cartOpen").addEventListener("click",()=>setCart(true));
$("heroChartButton").addEventListener("click",()=>setCart(true));
$("cartClose").addEventListener("click",()=>setCart(false));
$("cartBackdrop").addEventListener("click",()=>setCart(false));
$("checkoutForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
 if(!cart.size){toast("Please select at least one product.");return;}
 if(storeMode==="paused"){toast("The store is temporarily paused. Please contact EMD.");return;}
 const d=Object.fromEntries(new FormData(form).entries());
 const items=[...cart.values()].map(x=>({...x,quantity:Number(x.quantity)}));
 const id=crypto.randomUUID(),date=new Date().toISOString().slice(0,10).replaceAll("-","");
 const orderNo="EMD-"+date+"-"+Math.random().toString(36).slice(2,7).toUpperCase();
 $("submitRequest").disabled=true;$("submitRequest").textContent="Saving request…";
 confirmationTab=window.open("about:blank","_blank");if(confirmationTab)confirmationTab.opener=null;
 try{
  const {data:{user:authUser}}=await supabase.auth.getUser();
  const fullAddress=[d.business_name,d.delivery_address,d.city,"PIN "+d.pin].filter(Boolean).join(", ");
  const {error}=await supabase.from("store_orders").insert({
   id,order_number:orderNo,customer_id:authUser?.id||null,customer_name:d.customer_name,
   customer_email:d.customer_email||authUser?.email||null,customer_phone:d.customer_phone,
   delivery_address:fullAddress,notes:d.notes||"",items_json:items.map(x=>({
    product_id:x.product_id,sku:x.sku,name:x.name,molecule:x.molecule,dosage_form:x.dosage_form,
    category:x.category,quantity:x.quantity,source:x.source
   })),order_status:"new"
  });
  if(error)throw error;
  const childRows=items.map(x=>({order_id:id,product_id:x.product_id||null,sku:x.sku,product_name:x.name,quantity:x.quantity}));
  if(childRows.length){const child=await supabase.from("store_order_items").insert(childRows);if(child.error)console.warn("Order saved; child product rows need review:",child.error);}
  const msg=["EMD STORE — PRODUCT AVAILABILITY REQUEST","Reference: "+orderNo,"Business: "+d.business_name,"Contact: "+d.customer_name,"Mobile: "+d.customer_phone,"Email: "+(d.customer_email||"Not provided"),"Full address: "+fullAddress,"Selected products:",...items.map(x=>x.sku+" | "+x.name+" | "+x.molecule+" | "+x.dosage_form+" | Qty: "+x.quantity),"Note: "+(d.notes||"None"),"This is an enquiry only. Stock, price, licence eligibility, prescription requirements and any supply must be confirmed by EMD PHARMA."].join("\n");
  cart.clear();renderCart();form.reset();setCart(false);showOrderConfirmation(orderNo,"https://wa.me/917357204736?text="+encodeURIComponent(msg));
 }catch(err){console.error(err);if(confirmationTab&&!confirmationTab.closed)confirmationTab.close();confirmationTab=null;toast("Could not save request. Please try again.");}
 finally{$("submitRequest").disabled=false;$("submitRequest").textContent="Submit availability request ↗";}
});
load();
