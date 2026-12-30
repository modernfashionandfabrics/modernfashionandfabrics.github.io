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
    '<details id="acc-lang-box"><summary>Language</summary><div style="display:flex;gap:8px;padding-bottom:14px">' +
      '<button type="button" class="auth-submit auth-submit-muted" data-lang="en">English</button>' +
      '<button type="button" class="auth-submit auth-submit-muted" data-lang="bn">বাংলা</button></div></details>' +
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

  // ---- Language (English / বাংলা) ----
  var BN = {
"Quality ensures satisfaction": "মানেই সন্তুষ্টি",
"Preparing Sequence": "লোড হচ্ছে",
"Sequence": "শুরু",
"Services": "সেবা",
"Products": "পণ্য",
"Process": "কাজের ধাপ",
"Profile": "প্রোফাইল",
"Clean View": "লেখা লুকান",
"Show Copy": "লেখা দেখুন",
"Sign in": "সাইন ইন",
"Account": "অ্যাকাউন্ট",
"Search": "খুঁজুন",
"Scroll to explore": "নিচে স্ক্রল করুন",
"Your Design": "আপনার ডিজাইন",
"You tell us the style, sizes and quantity you need.": "কোন স্টাইল, কী সাইজ আর কত পিস লাগবে আমাদের জানান।",
"Your Fabric": "আপনার কাপড়",
"We buy the fabric to match your order.": "আপনার অর্ডার অনুযায়ী আমরা কাপড় কিনি।",
"Cut & Sew": "কাটিং ও সেলাই",
"Our team cuts and sews your garments in our Safipur factory.": "সফিপুরে আমাদের ফ্যাক্টরিতে আমাদের টিম কাপড় কেটে সেলাই করে।",
"Replay Sequence ↺": "আবার দেখুন ↺",
"Our Service": "আমাদের সেবা",
"Garments made to your order.": "আপনার অর্ডার অনুযায়ী পোশাক।",
"We are a garment factory in Safipur. The buyer tells us which fabric is needed, we purchase it, then cut and sew the garments.": "আমরা সফিপুরের একটি গার্মেন্টস ফ্যাক্টরি। বায়ার যে কাপড় বলেন, আমরা তা কিনে কাটিং ও সেলাই করে দিই।",
"Fabric": "কাপড়",
"As the buyer specifies": "বায়ার যেমন চান",
"Sourcing": "কাপড় সংগ্রহ",
"Purchased per order": "অর্ডার অনুযায়ী কেনা",
"Work": "কাজ",
"Cutting & sewing": "কাটিং ও সেলাই",
"Workers": "কর্মী",
"In operation": "চালু আছে",
"2 years": "2 বছর",
"SWATCH 01": "নমুনা 01",
"SWATCH 02": "নমুনা 02",
"Fabric type and weight follow the buyer's requirement.": "কাপড়ের ধরন ও ওজন বায়ারের চাহিদা অনুযায়ী।",
"Stitching": "সেলাই",
"Sewing is done to the buyer's design and measurements.": "বায়ারের ডিজাইন ও মাপ অনুযায়ী সেলাই করা হয়।",
"Sample Style": "নমুনা স্টাইল",
"T-shirts and pants.": "টি-শার্ট ও প্যান্ট।",
"Style, size and fit are made according to each buyer's order.": "স্টাইল, সাইজ ও ফিট প্রতিটি বায়ারের অর্ডার অনুযায়ী।",
"How We Work": "আমরা যেভাবে কাজ করি",
"From order to finished garment.": "অর্ডার থেকে তৈরি পোশাক।",
"1. Your order": "1. আপনার অর্ডার",
"Tell us the product, fabric, design, sizes and quantity.": "পণ্য, কাপড়, ডিজাইন, সাইজ ও পরিমাণ জানান।",
"2. Fabric purchase": "2. কাপড় কেনা",
"We buy the fabric according to your requirement.": "আপনার চাহিদা অনুযায়ী আমরা কাপড় কিনি।",
"3. Cutting & sewing": "3. কাটিং ও সেলাই",
"We cut and sew your order. Call or email us to discuss quantity and timing.": "আমরা আপনার অর্ডার কেটে সেলাই করি। পরিমাণ ও সময় নিয়ে কথা বলতে ফোন বা ইমেইল করুন।",
"Company Profile": "কোম্পানি প্রোফাইল",
"Business": "ব্যবসা",
"100% export-oriented knit garments manufacturer & exporter": "100% রপ্তানিমুখী নিট গার্মেন্টস প্রস্তুতকারক ও রপ্তানিকারক",
"Chairman": "চেয়ারম্যান",
"Director & contact person": "পরিচালক ও যোগাযোগ",
"Office & factory": "অফিস ও ফ্যাক্টরি",
"Men’s and ladies’ knitted T-shirts, polos, tank tops, trousers, children’s wear, ladies’ fashion wear, nightwear, maternity wear, pajamas, infants’ wear and all knit items": "ছেলে ও মেয়েদের নিট টি-শার্ট, পোলো, ট্যাংক টপ, ট্রাউজার, বাচ্চাদের পোশাক, মেয়েদের ফ্যাশন পোশাক, রাতের পোশাক, মাতৃত্বকালীন পোশাক, পায়জামা, শিশুদের পোশাক ও সব ধরনের নিট আইটেম",
"Production lines": "প্রোডাকশন লাইন",
"2 (a third line is projected)": "2 (তৃতীয় লাইনের পরিকল্পনা আছে)",
"Floor area": "ফ্লোরের আয়তন",
"5,000 sq. ft.": "5,000 বর্গফুট",
"Monthly capacity": "মাসিক সক্ষমতা",
"70,000 basic T-shirts · 45,000 polo shirts · 75,000 other fancy items": "70,000 বেসিক টি-শার্ট · 45,000 পোলো শার্ট · 75,000 অন্যান্য ফ্যান্সি আইটেম",
"Our mission": "আমাদের লক্ষ্য",
"A full range of knit products with good quality, on-time delivery and a reasonable price": "ভালো মান, সময়মতো ডেলিভারি ও ন্যায্য দামে সব ধরনের নিট পণ্য",
"List of Machinery": "মেশিনের তালিকা",
"Plain": "প্লেইন",
"Overlock": "ওভারলক",
"Flatlock": "ফ্ল্যাটলক",
"Back tape": "ব্যাক টেপ",
"Button hole": "বাটন হোল",
"Button stitch": "বাটন স্টিচ",
"Bar tack": "বার ট্যাক",
"Rib cutter": "রিব কাটার",
"Eyelet / snap button": "আইলেট / স্ন্যাপ বাটন",
"Kansai special": "কানসাই স্পেশাল",
"Elastic joint": "ইলাস্টিক জয়েন্ট",
"Feed-off-the-arm": "ফিড-অফ-দ্য-আর্ম",
"Cutting": "কাটিং",
"Electric boiler": "ইলেকট্রিক বয়লার",
"Vacuum iron table": "ভ্যাকুয়াম আয়রন টেবিল",
"Generator (33 KVA)": "জেনারেটর (33 KVA)",
"Total": "মোট",
"A Letter to Our Buyers": "বায়ারদের প্রতি চিঠি",
"Dear Sir, we are pleased to introduce Modern Fashion & Fabrics, a knitwear manufacturer and exporter. We know that lasting success depends on efficient, committed and high-quality work, so we have built a team of skilled and experienced knit industry professionals. We warmly invite you to visit our facility and see our products and services, and we look forward to a long and mutually beneficial relationship.": "প্রিয় মহোদয়, নিটওয়্যার প্রস্তুতকারক ও রপ্তানিকারক Modern Fashion & Fabrics-কে আপনার কাছে তুলে ধরতে পেরে আমরা আনন্দিত। আমরা জানি, স্থায়ী সাফল্য আসে দক্ষ, আন্তরিক ও মানসম্মত কাজ থেকে। তাই আমরা নিট শিল্পের দক্ষ ও অভিজ্ঞ কর্মীদের নিয়ে একটি টিম গড়েছি। আমাদের ফ্যাক্টরি, পণ্য ও সেবা দেখতে আপনাকে আন্তরিক আমন্ত্রণ। আপনার সাথে দীর্ঘ ও পারস্পরিক লাভজনক সম্পর্কের প্রত্যাশা করছি।",
"Sincerely, Mejanur Rahaman, Director": "বিনীত, Mejanur Rahaman, পরিচালক",
"Factory entrance": "ফ্যাক্টরির প্রবেশপথ",
"Sewing floor": "সেলাই ফ্লোর",
"Cutting table": "কাটিং টেবিল",
"Production floor": "প্রোডাকশন ফ্লোর",
"Fire safety point": "অগ্নি নিরাপত্তা পয়েন্ট",
"Fire-fighting equipment": "অগ্নি নির্বাপণ সরঞ্জাম",
"Notice board": "নোটিশ বোর্ড",
"Garments": "পোশাক",
"Send us your order.": "আপনার অর্ডার পাঠান।",
"Call or email us with your product, fabric and quantity.": "পণ্য, কাপড় ও পরিমাণ জানিয়ে ফোন বা ইমেইল করুন।",
"Address: Safipur (the office is just inside the lane)": "ঠিকানা: সফিপুর (গলি দিয়ে ঢুকলেই অফিস)",
"View on Google Map": "গুগল ম্যাপে দেখুন",
"Phone: +880 1714-565060": "ফোন: +880 1714-565060",
"Email: m.rahaman123@gmail.com": "ইমেইল: m.rahaman123@gmail.com",
"Email": "ইমেইল",
"Phone": "ফোন",
"Password": "পাসওয়ার্ড",
"New here?": "নতুন?",
"Create an account": "অ্যাকাউন্ট খুলুন",
"Forgot password?": "পাসওয়ার্ড ভুলে গেছেন?",
"Name": "নাম",
"Create account": "অ্যাকাউন্ট খুলুন",
"Back to sign in": "সাইন ইনে ফিরে যান",
"Phone number": "ফোন নম্বর",
"Include the country code, e.g. +8801714565060": "দেশের কোডসহ লিখুন, যেমন +8801714565060",
"Send code": "কোড পাঠান",
"Verification code": "ভেরিফিকেশন কোড",
"Verify & sign in": "যাচাই করে সাইন ইন",
"or": "অথবা",
"Sign in with Google": "Google দিয়ে সাইন ইন",
"Sign in with Facebook": "Facebook দিয়ে সাইন ইন",
"Welcome": "স্বাগতম",
"Edit name": "নাম বদলান",
"Save name": "নাম সেভ করুন",
"New phone number (+8801...)": "নতুন ফোন নম্বর (+8801...)",
"Change password": "পাসওয়ার্ড বদলান",
"Current password": "বর্তমান পাসওয়ার্ড",
"New password (at least 6 characters)": "নতুন পাসওয়ার্ড (কমপক্ষে 6 অক্ষর)",
"Forgot it? Email me a reset link": "ভুলে গেছেন? ইমেইলে রিসেট লিংক নিন",
"Delete account": "অ্যাকাউন্ট মুছুন",
"This removes your account permanently. It cannot be undone.": "অ্যাকাউন্টটি স্থায়ীভাবে মুছে যাবে, আর ফেরত আনা যাবে না।",
"Your password": "আপনার পাসওয়ার্ড",
"Yes, delete my account": "হ্যাঁ, আমার অ্যাকাউন্ট মুছে দিন",
"Sign out": "সাইন আউট",
"Language": "ভাষা",
"Verify and save": "যাচাই করে সেভ করুন",
"Our Service ": "আমাদের সেবা",
"Scroll Sequence": "শুরুর অ্যানিমেশন",
"Search services, products, process...": "সেবা, পণ্য, কাজের ধাপ খুঁজুন...",
"Name saved.": "নাম সেভ হয়েছে।",
"Enter your name.": "আপনার নাম লিখুন।",
"Code sent by SMS.": "SMS-এ কোড পাঠানো হয়েছে।",
"Phone number saved.": "ফোন নম্বর সেভ হয়েছে।",
"Password changed.": "পাসওয়ার্ড বদলানো হয়েছে।",
"Current password is incorrect.": "বর্তমান পাসওয়ার্ড ভুল।",
"Enter your current password.": "বর্তমান পাসওয়ার্ড লিখুন।",
"The new password needs at least 6 characters.": "নতুন পাসওয়ার্ড কমপক্ষে 6 অক্ষরের হতে হবে।",
"Tick the box to confirm.": "নিশ্চিত করতে বক্সে টিক দিন।",
"Enter your password.": "আপনার পাসওয়ার্ড লিখুন।",
"Enter the code from the SMS.": "SMS-এর কোডটি লিখুন।",
"Write the number with the country code, e.g. +8801XXXXXXXXX.": "দেশের কোডসহ নম্বর লিখুন, যেমন +8801XXXXXXXXX।",
"Enter a phone number first.": "আগে ফোন নম্বর লিখুন।",
"Type your email above first.": "আগে উপরে ইমেইল লিখুন।",
"If an account exists for this email, a reset link has been sent. Check spam too.": "এই ইমেইলে অ্যাকাউন্ট থাকলে রিসেট লিংক পাঠানো হয়েছে। Spam-ও দেখুন।",
"That email address doesn't look right.": "ইমেইলটি ঠিক মনে হচ্ছে না।",
"No account with that email. Try creating one.": "এই ইমেইলে কোনো অ্যাকাউন্ট নেই। নতুন খুলুন।",
"Incorrect password.": "পাসওয়ার্ড ভুল।",
"Incorrect email or password.": "ইমেইল বা পাসওয়ার্ড ভুল।",
"An account already exists with this email.": "এই ইমেইলে আগেই অ্যাকাউন্ট আছে।",
"Password should be at least 6 characters.": "পাসওয়ার্ড কমপক্ষে 6 অক্ষরের হতে হবে।",
"That phone number doesn't look right.": "ফোন নম্বরটি ঠিক মনে হচ্ছে না।",
"Too many attempts. Please try again later.": "অনেকবার চেষ্টা হয়েছে। পরে আবার করুন।",
"Incorrect verification code.": "ভেরিফিকেশন কোড ভুল।",
"Sign-in window was closed.": "সাইন ইন উইন্ডো বন্ধ করা হয়েছে।",
"Your browser blocked the Google window. Allow pop-ups and try again.": "ব্রাউজার পপ-আপ আটকে দিয়েছে। Pop-up চালু করে আবার চেষ্টা করুন।",
"For your security, sign out, sign in again, then retry.": "নিরাপত্তার জন্য সাইন আউট করে আবার সাইন ইন করে চেষ্টা করুন।",
"This phone number is already used by another account.": "এই নম্বর অন্য অ্যাকাউন্টে ব্যবহার হচ্ছে।",
"You already have an account with this email. Sign in the way you did before.": "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। আগে যেভাবে সাইন ইন করেছিলেন সেভাবে করুন।",
"The code has expired. Send a new one.": "কোডের মেয়াদ শেষ। নতুন কোড নিন।",
"No internet connection. Please try again.": "ইন্টারনেট নেই। আবার চেষ্টা করুন।",
"This option is not turned on yet.": "এই অপশনটি এখনো চালু হয়নি।",
"SMS codes are not turned on for this website yet.": "এই ওয়েবসাইটে SMS কোড এখনো চালু হয়নি।",
"This website address is not yet allowed to sign in.": "এই ওয়েবসাইট ঠিকানার সাইন ইন অনুমতি নেই।",
"Something went wrong. Please try again.": "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
"Could not connect. Check your internet connection and try again.": "সংযোগ হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"
};
  var lang = "en";
  try { lang = localStorage.getItem("mff-lang") === "bn" ? "bn" : "en"; } catch (e) {}

  function toBangla(text) {
    var key = text.replace(/\s+/g, " ").trim();
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(BN, key)) return text.replace(/\S[\s\S]*\S|\S/, BN[key]);
    if (key.indexOf("Signed in as ") === 0) return "সাইন ইন করা আছে: " + key.slice(13);
    if (key.indexOf("Reset link sent to ") === 0) return "রিসেট লিংক পাঠানো হয়েছে: " + key.slice(19).replace(". Check spam too.", "। Spam-ও দেখুন।");
    return null;
  }
  function translateText(node) {
    var parent = node.parentNode;
    if (!parent || /^(SCRIPT|STYLE)$/.test(parent.nodeName)) return;
    if (node.nodeValue !== node.mffBn) node.mffEn = node.nodeValue;
    var next = lang === "bn" ? toBangla(node.mffEn) : null;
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
    el.placeholder = lang === "bn" ? BN[el.mffEn] || el.mffEn : el.mffEn;
  }

  var bnStyle = document.createElement("style");
  bnStyle.textContent = "html[lang=bn] body,html[lang=bn] body *:not(svg):not(path){font-family:'Hind Siliguri',sans-serif!important;letter-spacing:0!important}" +
    ".lang-toggle{min-width:40px}";
  document.head.appendChild(bnStyle);

  var langBtn = document.createElement("button");
  langBtn.type = "button";
  langBtn.className = "icon-pill lang-toggle";
  var actions = document.querySelector(".topbar-actions");
  if (actions) actions.insertBefore(langBtn, actions.firstChild);

  var fontAdded = false;
  function setLang(next) {
    lang = next;
    try { localStorage.setItem("mff-lang", lang); } catch (e) {}
    if (lang === "bn" && !fontAdded) {
      fontAdded = true; // the Bangla font is downloaded only for Bangla readers
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600&display=swap";
      document.head.appendChild(link);
    }
    document.documentElement.lang = lang;
    langBtn.textContent = lang === "bn" ? "EN" : "বাং";
    langBtn.setAttribute("aria-label", lang === "bn" ? "Switch to English" : "বাংলায় দেখুন");
    translate(document.body);
    translatePlaceholders();
  }
  langBtn.addEventListener("click", function () { setLang(lang === "bn" ? "en" : "bn"); });
  panel.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });
  new MutationObserver(function (list) {
    if (lang !== "bn") return;
    list.forEach(function (m) {
      if (m.type === "characterData") translateText(m.target);
      else m.addedNodes.forEach(translate);
    });
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  setLang(lang);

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
