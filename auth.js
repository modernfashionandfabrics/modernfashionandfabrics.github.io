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
      return cred.user.updateProfile({ displayName: name });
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

  // ---- Account: profile edit ----
  var profileForm = document.getElementById("auth-profile-form");
  profileForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var msgEl = document.getElementById("auth-profile-msg");
    var errEl = document.getElementById("auth-profile-error");
    showError(msgEl, ""); showError(errEl, "");
    var user = auth && auth.currentUser;
    if (!user) return;
    var name = document.getElementById("auth-profile-name").value.trim();
    user.updateProfile({ displayName: name }).then(function () {
      showError(msgEl, "Saved.");
      var label = user.displayName || user.email || user.phoneNumber || "there";
      userLine.textContent = "Signed in as " + label;
    }).catch(function (err) { showError(errEl, friendly(err)); });
  });

  // ---- Account: change password ----
  var passwordForm = document.getElementById("auth-password-form");
  passwordForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var msgEl = document.getElementById("auth-password-msg");
    var errEl = document.getElementById("auth-password-error");
    showError(msgEl, ""); showError(errEl, "");
    var user = auth && auth.currentUser;
    if (!user) return;
    var current = document.getElementById("auth-current-password").value;
    var next = document.getElementById("auth-new-password").value;
    if (!user.email) {
      showError(errEl, "This account doesn't use a password (Google or phone sign-in).");
      return;
    }
    var cred = firebase.auth.EmailAuthProvider.credential(user.email, current);
    user.reauthenticateWithCredential(cred).then(function () {
      return user.updatePassword(next);
    }).then(function () {
      showError(msgEl, "Password updated.");
      passwordForm.reset();
    }).catch(function (err) { showError(errEl, friendly(err)); });
  });

  document.getElementById("auth-forgot-password").addEventListener("click", function () {
    var errEl = document.getElementById("auth-password-error");
    var msgEl = document.getElementById("auth-password-msg");
    showError(errEl, ""); showError(msgEl, "");
    var user = auth && auth.currentUser;
    if (!user || !user.email) {
      showError(errEl, "No email on this account to send a reset link to.");
      return;
    }
    auth.sendPasswordResetEmail(user.email).then(function () {
      showError(msgEl, "Reset email sent to " + user.email + ".");
    }).catch(function (err) { showError(errEl, friendly(err)); });
  });

  // ---- Account: delete ----
  var deleteOpen = document.getElementById("auth-delete-open");
  var deleteBox = document.getElementById("auth-delete-confirm");
  deleteOpen.addEventListener("click", function () {
    deleteBox.hidden = !deleteBox.hidden;
  });
  document.getElementById("auth-delete-cancel").addEventListener("click", function () {
    deleteBox.hidden = true;
    showError(document.getElementById("auth-delete-error"), "");
  });
  document.getElementById("auth-delete-confirm-btn").addEventListener("click", function () {
    var errEl = document.getElementById("auth-delete-error");
    showError(errEl, "");
    var user = auth && auth.currentUser;
    if (!user) return;
    function doDelete() {
      user.delete().catch(function (err) { showError(errEl, friendly(err)); });
    }
    if (user.email) {
      var pass = document.getElementById("auth-delete-password").value;
      if (!pass) { showError(errEl, "Enter your password to confirm."); return; }
      var cred = firebase.auth.EmailAuthProvider.credential(user.email, pass);
      user.reauthenticateWithCredential(cred).then(doDelete).catch(function (err) { showError(errEl, friendly(err)); });
    } else {
      doDelete();
    }
  });

  // ---- Auth state ----
  if (auth) auth.onAuthStateChanged(function (user) {
    if (user) {
      signedOut.hidden = true;
      signedIn.hidden = false;
      var label = user.displayName || user.email || user.phoneNumber || "there";
      userLine.textContent = "Signed in as " + label;
      openBtn.textContent = "Account";

      document.getElementById("auth-profile-name").value = user.displayName || "";
      document.getElementById("auth-profile-phone").value = user.phoneNumber || "";
      document.getElementById("auth-profile-phone").disabled = !!user.phoneNumber;

      var providerNote = document.getElementById("auth-account-provider-note");
      if (!user.email) {
        providerNote.hidden = false;
        providerNote.textContent = "Signed in with phone — password settings aren't available for this account.";
        passwordForm.style.display = "none";
        document.getElementById("auth-forgot-password").style.display = "none";
      } else {
        providerNote.hidden = true;
        passwordForm.style.display = "";
        document.getElementById("auth-forgot-password").style.display = "";
      }
      deleteBox.hidden = true;
    } else {
      signedOut.hidden = false;
      signedIn.hidden = true;
      openBtn.textContent = "Sign in";
    }
  });
})();
