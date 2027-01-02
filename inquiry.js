// Buyer inquiry: saved to Firestore; waits on the phone while there is no internet.
(function () {
  var KEY = "AIzaSyCJJ5L7CY3u9UMdGF-q1XBHZEfn3oSSDUs"; // public web key, limited to this website
  var BASE = "https://firestore.googleapis.com/v1/projects/modern-fashion-fabrics/databases/(default)/documents";
  var ADMINS = ["m.rahaman123@gmail.com"]; // who sees the inquiries (the database rules enforce it)
  var STORE = "mff-inquiries";
  var footer = document.querySelector("footer");
  if (!footer || !window.fetch) return;

  var css = document.createElement("style");
  css.textContent =
    "#inquiry,#inbox{max-width:640px;margin:48px auto;padding:0 16px;font:15px/1.5 Inter,system-ui,sans-serif}" +
    "#inquiry h2,#inbox h2{font-size:28px;margin-bottom:12px}" +
    "#inquiry label{display:block;margin-top:12px;font-size:13px;opacity:.8}" +
    "#inquiry input,#inquiry textarea{width:100%;margin-top:4px;padding:12px;border:1px solid #8c7a4e66;border-radius:12px;background:transparent;color:inherit;font:inherit}" +
    "#inquiry button,#inbox button{margin-top:16px;padding:12px 24px;border:0;border-radius:999px;background:#60563b;color:#fff;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}" +
    "#inquiry [role=status]{margin-top:10px;font-size:14px}" +
    "#inbox article{border:1px solid #8c7a4e4d;border-radius:12px;padding:12px;margin-top:10px;white-space:pre-wrap;overflow-wrap:anywhere}";
  document.head.appendChild(css);

  var box = document.createElement("section");
  box.id = "inquiry";
  box.innerHTML =
    '<h2>Send an inquiry</h2><form>' +
    '<label>Your name<input name="name" required maxlength="80" autocomplete="name"></label>' +
    '<label>Phone or email<input name="contact" required maxlength="120"></label>' +
    '<label>Product<input name="product" required maxlength="120" placeholder="T-shirt, polo, trouser..."></label>' +
    '<label>Quantity (pieces)<input name="quantity" maxlength="20" inputmode="numeric"></label>' +
    '<label>Message<textarea name="message" rows="4" maxlength="1000"></textarea></label>' +
    '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
    '<button type="submit">Send inquiry</button><p role="status"></p></form>';
  footer.parentNode.insertBefore(box, footer);
  var form = box.querySelector("form"), status = box.querySelector("[role=status]");

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch (e) { return []; } }
  var memory = load();
  function save() { try { localStorage.setItem(STORE, JSON.stringify(memory)); } catch (e) {} }
  function newId() {
    var a = new Uint8Array(16); crypto.getRandomValues(a);
    return [].map.call(a, function (n) { return (n + 256).toString(16).slice(1); }).join("");
  }

  // Spam protection: a hidden trap field, a minimum filling time, and a limit per device.
  var opened = 0, justSent = "";
  form.addEventListener("focusin", function () { if (!opened) opened = Date.now(); });
  function tooMany() {
    var t = [];
    try { t = JSON.parse(localStorage.getItem(STORE + "-times")) || []; } catch (e) {}
    t = t.filter(function (x) { return Date.now() - x < 3600000; });
    if (t.length >= 3) return true;
    t.push(Date.now());
    try { localStorage.setItem(STORE + "-times", JSON.stringify(t)); } catch (e) {}
    return false;
  }

  // Background queue. Each inquiry keeps one id, so sending it again can never make a copy.
  var sending = false;
  function flush() {
    if (sending || !memory.length) return;
    sending = true;
    var item = memory[0], fields = {};
    Object.keys(item.data).forEach(function (k) { fields[k] = { stringValue: item.data[k] }; });
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 10000);
    fetch(BASE + "/inquiries?documentId=" + item.id + "&key=" + KEY, {
      method: "POST", signal: stop.signal,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: fields })
    }).then(function (r) {
      clearTimeout(timer); sending = false;
      if (r.ok || r.status === 409) { // 409: it had already arrived
        memory = load().filter(function (x) { return x.id !== item.id; }); save();
        status.textContent = "Thank you. Your inquiry has been sent.";
        // thank-you page only for the one just typed, never for a later background retry
        if (justSent === item.id && !memory.length) { location.href = "thank-you.html"; return; }
        flush();
      } else {
        status.textContent = "Could not send right now. It is saved and will be tried again. You can also use WhatsApp.";
      }
    }).catch(function () {
      clearTimeout(timer); sending = false;
      status.textContent = "No internet. Your inquiry is saved and will be sent automatically.";
    });
  }
  addEventListener("online", flush);
  addEventListener("load", flush);
  setInterval(flush, 60000);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = { sentAt: new Date().toISOString() };
    ["name", "contact", "product", "quantity", "message"].forEach(function (k) { data[k] = form.elements[k].value.trim(); });
    if (!data.name || !data.contact || !data.product) { status.textContent = "Please fill in name, contact and product."; return; }
    if (form.elements.website.value || Date.now() - opened < 3000) { status.textContent = "Please wait a moment and press Send again."; return; }
    if (tooMany()) { status.textContent = "You have sent several inquiries. Please use WhatsApp, or try again in an hour."; return; }
    justSent = newId();
    memory = load(); memory.push({ id: justSent, data: data }); save();
    form.reset(); status.textContent = "Sending...";
    flush();
  });

  // Admin inbox: only for the owner's verified Google sign-in
  var inbox = document.createElement("section");
  inbox.id = "inbox"; inbox.hidden = true;
  inbox.innerHTML = '<h2>Inquiries</h2><button type="button">Refresh</button><div></div>';
  footer.parentNode.insertBefore(inbox, footer);
  var list = inbox.querySelector("div"), user = null;

  function show() {
    if (!user) return;
    list.textContent = "Loading...";
    user.getIdToken().then(function (token) {
      return fetch(BASE + ":runQuery", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "inquiries" }], orderBy: [{ field: { fieldPath: "sentAt" }, direction: "DESCENDING" }], limit: 50 } })
      });
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        list.textContent = "";
        rows.forEach(function (row) {
          if (!row.document) return;
          var f = row.document.fields, card = document.createElement("article");
          function v(k) { return (f[k] && f[k].stringValue) || ""; }
          // textContent: whatever a visitor typed is shown as plain text, never run
          card.textContent = new Date(v("sentAt")).toLocaleString() + "\n" + v("name") + " (" + v("contact") + ")\n" +
            v("product") + (v("quantity") ? ", " + v("quantity") + " pcs" : "") + (v("message") ? "\n" + v("message") : "");
          var del = document.createElement("button");
          del.type = "button"; del.textContent = "Delete"; del.style.cssText = "display:block;margin-top:8px;padding:8px 18px";
          del.addEventListener("click", function () {
            if (!confirm("Delete this inquiry? It cannot be brought back.")) return;
            del.disabled = true;
            user.getIdToken().then(function (token) {
              return fetch("https://firestore.googleapis.com/v1/" + row.document.name, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
            }).then(function (r) {
              if (!r.ok) throw new Error(r.status);
              card.remove();
              if (!list.children.length) list.textContent = "No inquiries yet.";
            }).catch(function () { del.disabled = false; del.textContent = "Could not delete. Try again"; });
          });
          card.appendChild(del);
          list.appendChild(card);
        });
        if (!list.children.length) list.textContent = "No inquiries yet.";
      }).catch(function () { list.textContent = "Could not load. Check that the database rules are published."; });
  }
  inbox.querySelector("button").addEventListener("click", show);

  var tries = 0, wait = setInterval(function () {
    if (window.firebase && firebase.apps && firebase.apps.length && firebase.auth) {
      clearInterval(wait);
      firebase.auth().onAuthStateChanged(function (u) {
        user = u && u.emailVerified && ADMINS.indexOf(u.email) >= 0 ? u : null;
        inbox.hidden = !user;
        if (user) show(); else list.textContent = "";
      });
    } else if (++tries > 240) clearInterval(wait);
  }, 500);
})();
