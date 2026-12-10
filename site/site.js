const tabList = document.querySelector("[data-workbench] .tab-list");
const tabs = Array.from(tabList.querySelectorAll("button"));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
const forward = document.documentElement.dir === "rtl" ? -1 : 1;
const languagePicker = document.querySelector(".language-picker");
const languageLinks = languagePicker.querySelectorAll("a[hreflang]");

function updateLanguageLinks() {
  const fragment = document.getElementById(location.hash.slice(1)) ? location.hash : "";
  for (const link of languageLinks) link.hash = fragment;
}

function selectTab(index) {
  tabs.forEach((tab, tabIndex) => {
    const selected = tabIndex === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[tabIndex].hidden = !selected;
  });
}

function activateTab(index) {
  selectTab(index);
  history.replaceState(history.state, "", "#" + panels[index].id);
  updateLanguageLinks();
}

function restoreLocation() {
  const index = panels.findIndex((panel) => "#" + panel.id === location.hash);
  if (index >= 0) selectTab(index);
  else if (!location.hash || location.hash === "#workbench") selectTab(0);
  updateLanguageLinks();
}

tabList.setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  tab.setAttribute("role", "tab");
  panels[index].setAttribute("role", "tabpanel");
  panels[index].setAttribute("aria-labelledby", tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener("click", () => activateTab(index));
  tab.addEventListener("keydown", (event) => {
    let next;
    switch (event.key) {
      case "ArrowRight":
        next = (index + forward + tabs.length) % tabs.length;
        break;
      case "ArrowLeft":
        next = (index - forward + tabs.length) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    activateTab(next);
    tabs[next].focus();
  });
});

selectTab(0);
tabList.hidden = false;
restoreLocation();
window.addEventListener("hashchange", restoreLocation);
window.addEventListener("pageshow", restoreLocation);

languagePicker.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && languagePicker.open) {
    languagePicker.open = false;
    languagePicker.querySelector("summary").focus();
  }
});
languagePicker.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !languagePicker.contains(event.relatedTarget)) languagePicker.open = false;
});
document.addEventListener("click", (event) => {
  if (languagePicker.open && !languagePicker.contains(event.target)) {
    languagePicker.open = false;
  }
});
