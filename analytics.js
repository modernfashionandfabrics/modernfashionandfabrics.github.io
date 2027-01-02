// Google Analytics: only on the real website, and only after the page has loaded
(function () {
  if (location.hostname !== "modernfashionandfabrics.github.io") return;
  var ID = "G-H5TCJBNDBT";
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", ID);
  if (/thank-you\.html$/.test(location.pathname)) gtag("event", "generate_lead"); // an inquiry was sent
  function load() {
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") load();
  else addEventListener("load", function () { setTimeout(load, 800); });
})();
