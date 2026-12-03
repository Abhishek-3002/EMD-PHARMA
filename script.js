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
