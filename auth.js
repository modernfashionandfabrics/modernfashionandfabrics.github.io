// Modern Fashion & Fabrics — sign in (Firebase Authentication)
(function () {
  "use strict";

  var firebaseConfig = {
    apiKey: "AIzaSyCJJ5L7CY3u9UMdGF-q1XBHZEfn3oSSDUs",
    authDomain: "modern-fashion-fabrics.firebaseapp.com",
    projectId: "modern-fashion-fabrics",
    storageBucket: "modern-fashion-fabrics.firebasestorage.app",
    messagingSenderId: "300971908666",
    appId: "1:300971908666:web:20789b272b4998cf309f03",
  };

  var fbReady = !!window.firebase;
  var auth = null;
  if (fbReady) {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
  }

  var overlay = document.getElementById("auth-overlay");
  var openBtn = document.getElementById("auth-open");
  var closeBtn = document.getElementById("auth-close");
  var signedOut = document.getElementById("auth-signed-out");
  var signedIn = document.getElementById("auth-signed-in");
  var userLine = document.getElementById("auth-user-line");
  var signOutBtn = document.getElementById("auth-signout");

  function openModal() {
    overlay.hidden = false;
    document.body.classList.add("auth-modal-open");
    if (!fbReady) {
      showError(document.getElementById("auth-email-error"), "Could not connect. Check your internet connection and try again.");
    }
  }
  function closeModal() {
    overlay.hidden = true;
    document.body.classList.remove("auth-modal-open");
  }
  openBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !overlay.hidden) closeModal();
  });

  // ---- Tabs (Email / Phone) ----
  var tabs = document.querySelectorAll(".auth-tab");
  var panes = document.querySelectorAll(".auth-pane");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.remove("is-active"); });
      t.classList.add("is-active");
      var target = t.getAttribute("data-tab");
      panes.forEach(function (p) {
        var show = p.getAttribute("data-pane") === target || (target === "email" && p.getAttribute("data-pane") === "email");
        p.hidden = !(p.getAttribute("data-pane") === target);
        p.classList.toggle("is-active", p.getAttribute("data-pane") === target);
      });
    });
  });

  // ---- Email sign-in / sign-up switch ----
  var emailForm = document.getElementById("auth-email-form");
  var signupForm = document.getElementById("auth-signup-form");
  document.getElementById("auth-go-signup").addEventListener("click", function () {
    emailForm.hidden = true;
    signupForm.hidden = false;
  });
  document.getElementById("auth-go-signin").addEventListener("click", function () {
    signupForm.hidden = true;
    emailForm.hidden = false;
  });

  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = !msg;
  }
  function friendly(err) {
    var map = {
      "auth/invalid-email": "That email address doesn't look right.",
      "auth/user-not-found": "No account with that email. Try creating one.",
      "auth/wrong-password": "Incorrect password.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/email-already-in-use": "An account already exists with this email.",
      "auth/weak-password": "Password should be at least 6 characters.",
      "auth/invalid-phone-number": "That phone number doesn't look right.",
      "auth/too-many-requests": "Too many attempts. Please try again later.",
      "auth/invalid-verification-code": "Incorrect verification code.",
      "auth/popup-closed-by-user": "Sign-in window was closed.",
      "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
      "auth/requires-recent-login": "For your security, sign out, sign in again, then retry.",
      "auth/credential-already-in-use": "This phone number is already used by another account.",
      "auth/account-exists-with-different-credential": "You already have an account with this email. Sign in the way you did before.",
      "auth/code-expired": "The code has expired. Send a new one.",
      "auth/network-request-failed": "No internet connection. Please try again.",
      "auth/operation-not-allowed": "This option is not turned on yet.",
      "auth/billing-not-enabled": "SMS codes are not turned on for this website yet.",
      "auth/unauthorized-domain": "This website address is not yet allowed to sign in.",
    };
    return map[err && err.code] || "Something went wrong. Please try again.";
  }

  emailForm.addEventListener("submit", function (e) {
    e.preventDefault();
    showError(document.getElementById("auth-email-error"), "");
    var email = document.getElementById("auth-email").value.trim();
    var pass = document.getElementById("auth-password").value;
    if (!auth) return;
    auth.signInWithEmailAndPassword(email, pass).catch(function (err) {
      showError(document.getElementById("auth-email-error"), friendly(err));
    });
  });

  signupForm.addEventListener("submit", function (e) {
    e.preventDefault();
    showError(document.getElementById("auth-signup-error"), "");
    var name = document.getElementById("auth-name").value.trim();
    var email = document.getElementById("auth-signup-email").value.trim();
    var pass = document.getElementById("auth-signup-password").value;
    if (!auth) return;
    auth.createUserWithEmailAndPassword(email, pass).then(function (cred) {
      return cred.user.updateProfile({ displayName: name }).then(function () { showAccount(auth.currentUser); });
    }).catch(function (err) {
      showError(document.getElementById("auth-signup-error"), friendly(err));
    });
  });

  // ---- Google sign-in ----
  document.getElementById("auth-google").addEventListener("click", function () {
    if (!auth) return;
    var provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).catch(function (err) {
      showError(document.getElementById("auth-email-error"), friendly(err));
    });
  });

  // ---- Facebook sign-in ----
  var googleBtn = document.getElementById("auth-google");
  var fbBtn = document.createElement("button");
  fbBtn.type = "button";
  fbBtn.id = "auth-facebook";
  fbBtn.className = "auth-google";
  fbBtn.style.marginTop = "10px";
  var FACEBOOK_READY = false; // set to true after the Facebook app is set up in Firebase
  if (!FACEBOOK_READY) fbBtn.style.display = "none";
  fbBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M13.5 24v-8.6h2.8l.5-3.4h-3.3V9.8c0-1 .5-1.8 1.9-1.8h1.5V5.1s-1.2-.2-2.4-.2c-2.5 0-4 1.5-4 4.2V12H7.7v3.4h2.8V24z"/></svg><span>Sign in with Facebook</span>';
  googleBtn.parentNode.insertBefore(fbBtn, googleBtn.nextSibling);
  fbBtn.addEventListener("click", function () {
    if (!auth) return;
    auth.signInWithPopup(new firebase.auth.FacebookAuthProvider()).catch(function (err) {
      showError(document.getElementById("auth-email-error"), friendly(err));
    });
  });

  // ---- Phone sign-in (invisible reCAPTCHA) ----
  var confirmationResult = null;
  var recaptchaVerifier = null;

  function getVerifier() {
    if (!recaptchaVerifier) {
      recaptchaVerifier = new firebase.auth.RecaptchaVerifier("auth-recaptcha-container", {
        size: "invisible",
      });
    }
    return recaptchaVerifier;
  }

  document.getElementById("auth-send-code").addEventListener("click", function () {
    var errEl = document.getElementById("auth-phone-error");
    showError(errEl, "");
    var phone = document.getElementById("auth-phone").value.trim();
    if (!phone) { showError(errEl, "Enter a phone number first."); return; }
    if (!auth) { showError(errEl, "Could not connect. Check your internet connection and try again."); return; }
    auth.signInWithPhoneNumber(phone, getVerifier()).then(function (result) {
      confirmationResult = result;
      document.getElementById("auth-code-row").hidden = false;
    }).catch(function (err) {
      showError(errEl, friendly(err));
      if (recaptchaVerifier) { recaptchaVerifier.clear(); recaptchaVerifier = null; }
    });
  });

  document.getElementById("auth-verify-code").addEventListener("click", function () {
    var errEl = document.getElementById("auth-phone-error");
    showError(errEl, "");
    var code = document.getElementById("auth-code").value.trim();
    if (!confirmationResult || !code) return;
    confirmationResult.confirm(code).catch(function (err) {
      showError(errEl, friendly(err));
    });
  });

  // ---- Sign out ----
  signOutBtn.addEventListener("click", function () {
    if (auth) auth.signOut();
  });

  // ---- Account options ----
  var style = document.createElement("style");
  style.textContent =
    "#account-panel{margin:14px 0}" +
    "#account-panel details{border-top:1px solid rgba(96,86,59,.25)}" +
    "#account-panel summary{cursor:pointer;padding:12px 2px;font:500 14px Inter,sans-serif}" +
    "#account-panel form{padding-bottom:14px}" +
    "#account-panel [hidden]{display:none}" +
    ".acc-msg{font:500 13px Inter,sans-serif;margin:10px 0 0;color:#4f7a3a}" +
    ".acc-msg.is-error{color:#b3453a}" +
    ".acc-danger summary{color:#b3453a}" +
    ".acc-danger .auth-submit{background:#b3453a}" +
    ".acc-check{display:flex;gap:8px;align-items:flex-start;font:400 13px Inter,sans-serif;margin-top:12px}";
  document.head.appendChild(style);

  function field(id, label, type, auto) {
    return '<label class="auth-label">' + label + '<input id="' + id + '" type="' + type + '" autocomplete="' + auto + '"></label>';
  }
  function section(id, title, body, button, extra) {
    return '<details id="' + id + '"' + (extra || "") + '><summary>' + title + '</summary><form novalidate>' + body +
      '<p class="acc-msg" role="status" hidden></p><button type="submit" class="auth-submit">' + button + "</button></form></details>";
  }

  var panel = document.createElement("div");
  panel.id = "account-panel";
  panel.innerHTML =
    section("acc-name-box", "Edit name", field("acc-name", "Name", "text", "name"), "Save name") +
    section("acc-phone-box", "Phone number",
      field("acc-phone", "New phone number (+8801...)", "tel", "tel") +
      '<div id="acc-code-row" hidden>' + field("acc-code", "Verification code", "text", "one-time-code") + "</div>" +
      '<div id="acc-recaptcha"></div>', "Send code") +
    section("acc-pass-box", "Change password",
      field("acc-old", "Current password", "password", "current-password") +
      field("acc-new", "New password (at least 6 characters)", "password", "new-password") +
      '<p class="auth-switch"><button type="button" id="acc-forgot" class="auth-link">Forgot it? Email me a reset link</button></p>',
      "Change password") +
    section("acc-delete-box", "Delete account",
      '<p class="auth-hint">This removes your account permanently. It cannot be undone.</p>' +
      '<div id="acc-del-pass-row">' + field("acc-del-pass", "Your password", "password", "current-password") + "</div>" +
      '<label class="acc-check"><input id="acc-sure" type="checkbox"> Yes, delete my account</label>',
      "Delete account", ' class="acc-danger"');
  signedIn.insertBefore(panel, signOutBtn);

  function $(id) { return document.getElementById(id); }
  function say(boxId, text, isError) {
    var p = $(boxId).querySelector(".acc-msg");
    p.textContent = text;
    p.hidden = !text;
    p.classList.toggle("is-error", !!isError);
  }
  function has(user, provider) {
    return user.providerData.some(function (p) { return p.providerId === provider; });
  }
  function accountError(boxId, err) {
    var wrong = err && (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential");
    say(boxId, wrong ? "Current password is incorrect." : friendly(err), true);
  }
  // Runs one action per form at a time, with the button locked meanwhile
  function onSubmit(boxId, action) {
    var form = $(boxId).querySelector("form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var user = auth && auth.currentUser;
      if (!user) return;
      var btn = form.querySelector(".auth-submit");
      btn.disabled = true;
      say(boxId, "");
      Promise.resolve()
        .then(function () { return action(user); })
        .catch(function (err) { accountError(boxId, err); })
        .then(function () { btn.disabled = false; });
    });
  }
  function confirmPassword(user, password) {
    var cred = firebase.auth.EmailAuthProvider.credential(user.email, password);
    return user.reauthenticateWithCredential(cred);
  }

  function showAccount(user) {
    if (!user) return;
    userLine.textContent = "Signed in as " + (user.displayName || user.email || user.phoneNumber || "there") +
      (user.displayName && (user.email || user.phoneNumber) ? " (" + (user.email || user.phoneNumber) + ")" : "") +
      (user.phoneNumber && user.email ? " · " + user.phoneNumber : "");
    $("acc-name").value = user.displayName || "";
    var withPassword = has(user, "password");
    $("acc-pass-box").hidden = !withPassword;
    $("acc-del-pass-row").hidden = !withPassword;
  }
  var phoneId = null;
  var accVerifier = null;
  function resetPhoneStep() {
    phoneId = null;
    $("acc-code-row").hidden = true;
    $("acc-phone-box").querySelector(".auth-submit").textContent = "Send code";
    if (accVerifier) { accVerifier.clear(); accVerifier = null; $("acc-recaptcha").innerHTML = ""; }
  }
  function resetAccount() {
    panel.querySelectorAll("form").forEach(function (f) { f.reset(); });
    panel.querySelectorAll("details").forEach(function (d) { d.open = false; });
    panel.querySelectorAll(".acc-msg").forEach(function (p) { p.hidden = true; });
    resetPhoneStep();
  }

  onSubmit("acc-name-box", function (user) {
    var name = $("acc-name").value.trim();
    if (!name) return say("acc-name-box", "Enter your name.", true);
    return user.updateProfile({ displayName: name }).then(function () {
      showAccount(user);
      say("acc-name-box", "Name saved.");
    });
  });

  $("acc-phone").addEventListener("input", function () { if (phoneId) resetPhoneStep(); });
  onSubmit("acc-phone-box", function (user) {
    if (!phoneId) {
      var phone = $("acc-phone").value.replace(/[\s-]/g, "");
      if (!/^\+\d{8,15}$/.test(phone)) return say("acc-phone-box", "Write the number with the country code, e.g. +8801XXXXXXXXX.", true);
      if (!accVerifier) accVerifier = new firebase.auth.RecaptchaVerifier("acc-recaptcha", { size: "invisible" });
      return new firebase.auth.PhoneAuthProvider().verifyPhoneNumber(phone, accVerifier).then(function (id) {
        phoneId = id;
        $("acc-code-row").hidden = false;
        $("acc-phone-box").querySelector(".auth-submit").textContent = "Verify and save";
        say("acc-phone-box", "Code sent by SMS.");
      }).catch(function (err) { resetPhoneStep(); throw err; });
    }
    var code = $("acc-code").value.trim();
    if (!code) return say("acc-phone-box", "Enter the code from the SMS.", true);
    return user.updatePhoneNumber(firebase.auth.PhoneAuthProvider.credential(phoneId, code)).then(function () {
      resetPhoneStep();
      $("acc-phone").value = "";
      showAccount(auth.currentUser);
      say("acc-phone-box", "Phone number saved.");
    });
  });

  onSubmit("acc-pass-box", function (user) {
    var oldPass = $("acc-old").value;
    var newPass = $("acc-new").value;
    if (!oldPass) return say("acc-pass-box", "Enter your current password.", true);
    if (newPass.length < 6) return say("acc-pass-box", "The new password needs at least 6 characters.", true);
    return confirmPassword(user, oldPass)
      .then(function () { return user.updatePassword(newPass); })
      .then(function () {
        $("acc-old").value = "";
        $("acc-new").value = "";
        say("acc-pass-box", "Password changed.");
      });
  });
  $("acc-forgot").addEventListener("click", function () {
    var user = auth && auth.currentUser;
    if (!user || !user.email) return;
    auth.sendPasswordResetEmail(user.email)
      .then(function () { say("acc-pass-box", "Reset link sent to " + user.email + ". Check spam too."); })
      .catch(function (err) { accountError("acc-pass-box", err); });
  });

  onSubmit("acc-delete-box", function (user) {
    if (!$("acc-sure").checked) return say("acc-delete-box", "Tick the box to confirm.", true);
    var check = Promise.resolve();
    if (has(user, "password")) {
      if (!$("acc-del-pass").value) return say("acc-delete-box", "Enter your password.", true);
      check = confirmPassword(user, $("acc-del-pass").value);
    } else if (has(user, "google.com")) {
      check = user.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
    } else if (has(user, "facebook.com")) {
      check = user.reauthenticateWithPopup(new firebase.auth.FacebookAuthProvider());
    }
    return check.then(function () { return user.delete(); }).then(closeModal);
  });

  // Forgot password on the sign-in form
  var forgot = document.createElement("p");
  forgot.className = "auth-switch";
  forgot.innerHTML = '<button type="button" class="auth-link">Forgot password?</button>';
  emailForm.appendChild(forgot);
  forgot.firstChild.addEventListener("click", function () {
    var errEl = $("auth-email-error");
    var email = $("auth-email").value.trim();
    if (!auth) return;
    if (!email) { showError(errEl, "Type your email above first."); return; }
    auth.sendPasswordResetEmail(email)
      .then(function () { showError(errEl, "If an account exists for this email, a reset link has been sent. Check spam too."); })
      .catch(function (err) { showError(errEl, friendly(err)); });
  });

  // ---- Language ----
  var NAMES = { en: "English", bn: "Bangla", hi: "Hindi", ar: "Arabic", zh: "Chinese", es: "Spanish", fr: "French", de: "German" };
  var lang = "en";
  try { lang = localStorage.getItem("mff-lang") || "en"; } catch (e) {}
  if (!NAMES.hasOwnProperty(lang)) lang = "en";
  var words = {}; // the chosen language's dictionary

  function lookup(text) {
    var key = text.replace(/\s+/g, " ").trim();
    if (!key) return null;
    var has = Object.prototype.hasOwnProperty;
    if (has.call(words, key)) return text.replace(/\S[\s\S]*\S|\S/, words[key]);
    if (key.indexOf("Signed in as ") === 0 && words.__signed) return words.__signed + key.slice(13);
    if (key.indexOf("Reset link sent to ") === 0 && words.__reset) return words.__reset + key.slice(19).replace(". Check spam too.", " (Spam)");
    return null;
  }
  function translateText(node) {
    var parent = node.parentNode;
    if (!parent || /^(SCRIPT|STYLE)$/.test(parent.nodeName)) return;
    if (node.nodeValue !== node.mffBn) node.mffEn = node.nodeValue;
    var next = lang === "en" ? null : lookup(node.mffEn);
    node.mffBn = next;
    var want = next === null ? node.mffEn : next;
    if (node.nodeValue !== want) node.nodeValue = want;
  }
  function translate(root) {
    if (root.nodeType === 3) return translateText(root);
    if (root.nodeType !== 1) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) translateText(node);
  }
  function translatePlaceholders() {
    var el = document.getElementById("sequence-search-input");
    if (!el) return;
    if (!el.mffEn) el.mffEn = el.placeholder;
    el.placeholder = words[el.mffEn] || el.mffEn;
  }

  var langStyle = document.createElement("style");
  langStyle.textContent = "html[lang=bn] body,html[lang=bn] body *:not(svg):not(path):not(.sequence-headline){font-family:'Hind Siliguri',sans-serif!important}" +
    "html[lang=bn] body *,html[lang=hi] body *,html[lang=ar] body *{letter-spacing:0!important}" +
    "html[lang=ar] p,html[lang=ar] h2,html[lang=ar] h3,html[lang=ar] dd,html[lang=ar] li{direction:rtl}" +
    "#clean-toggle{display:none!important}#lang-row select option{color:#2d2618;background:#fff}" +
    "#lang-row select{display:block;width:100%;margin-top:6px;padding:10px;border:1px solid rgba(96,86,59,.35);border-radius:8px;background:transparent;color:inherit;font:400 15px Inter,sans-serif}";
  // Phones: sign in becomes a round icon button so the menu stays on screen
  function icon(path) {
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8a7d55" stroke-width="1.7" stroke-linecap="round">' + path + "</svg>") + '")';
  }
  langStyle.textContent += "@media (max-width:640px){" +
    ".topbar #auth-open{width:38px!important;min-width:38px!important;height:38px;padding:0!important;border-radius:50%;font-size:0!important;background-repeat:no-repeat!important;background-position:center!important;background-size:20px!important}" +
    ".topbar #auth-open{background-image:" + icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>') + "!important}}";
  // Sign in stays in the top bar on the whole page, not only during the shirt animation
  langStyle.textContent += "body.past-sequence #auth-open{display:inline-flex!important;align-items:center;justify-content:center;opacity:1!important;visibility:visible!important;pointer-events:auto!important}";
  document.head.appendChild(langStyle);

  function makeSelect(cls) {
    var sel = document.createElement("select");
    sel.className = cls;
    sel.setAttribute("aria-label", "Language");
    Object.keys(NAMES).forEach(function (code) { sel.add(new Option(NAMES[code], code)); });
    sel.addEventListener("change", function () { setLang(sel.value); });
    return sel;
  }
  // Language lives inside the sign-in / account window, not in the top bar
  var langRow = document.createElement("div");
  langRow.id = "lang-row";
  langRow.innerHTML = '<label class="auth-label">Language</label>';
  var panelSelect = makeSelect("lang-panel");
  langRow.firstChild.appendChild(panelSelect);
  signedIn.parentNode.appendChild(langRow);

  var fontAdded = false;
  var loading = null;
  function loadWords() {
    if (window.MFF_LANGS) return Promise.resolve();
    if (!loading) loading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "languages.js?v=3";
      s.onload = resolve;
      s.onerror = function () { loading = null; s.remove(); reject(); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function apply() {
    words = lang === "en" ? {} : (window.MFF_LANGS || {})[lang] || {};
    if (lang === "bn" && !fontAdded) {
      fontAdded = true; // the Bangla font is downloaded only for Bangla readers
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600&display=swap";
      document.head.appendChild(link);
    }
    document.documentElement.lang = lang;
    panelSelect.value = lang;
    translate(document.body);
    translatePlaceholders();
  }
  function setLang(next) {
    lang = next;
    try { localStorage.setItem("mff-lang", lang); } catch (e) {}
    if (lang === "en") return apply();
    loadWords().then(apply, function () { lang = "en"; apply(); });
  }
  new MutationObserver(function (list) {
    if (lang === "en") return;
    list.forEach(function (m) {
      if (m.type === "characterData") translateText(m.target);
      else m.addedNodes.forEach(translate);
    });
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  if (lang !== "en") setLang(lang); else apply();

  // ---- Android app download (shown only once the APK file is on the site) ----
  var APK = "ModernFashion.apk";
  fetch(APK, { method: "HEAD", cache: "no-store" }).then(function (res) {
    var mapLink = document.querySelector('a[href*="maps.app.goo.gl"]');
    if (!res.ok || !mapLink || window.matchMedia("(display-mode: standalone)").matches) return;
    var box = document.createElement("p");
    box.style.cssText = "margin:18px 0;flex-basis:100%;width:100%";
    box.innerHTML = '<a href="' + APK + '" download style="display:inline-block;padding:12px 22px;border-radius:999px;background:#60563b;color:#fff;font:600 14px Inter,sans-serif;text-decoration:none">Download Android App</a>';
    var line = mapLink.closest("p") || mapLink;
    line.parentNode.insertBefore(box, line.nextSibling);
  }).catch(function () {});

  // ---- Auth state ----
  if (auth) auth.onAuthStateChanged(function (user) {
    if (user) {
      signedOut.hidden = true;
      signedIn.hidden = false;
      showAccount(user);
      openBtn.textContent = "Account";
    } else {
      signedOut.hidden = false;
      signedIn.hidden = true;
      openBtn.textContent = "Sign in";
      resetAccount();
    }
  });
})();
