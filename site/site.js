const tabList = document.querySelector("[data-workbench] .tab-list");
const tabs = Array.from(tabList.querySelectorAll("button"));
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
const forward = document.documentElement.dir === "rtl" ? -1 : 1;

function selectTab(index, moveFocus = false) {
  tabs.forEach((tab, tabIndex) => {
    const selected = tabIndex === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[tabIndex].hidden = !selected;
  });

  if (moveFocus) {
    tabs[index].focus();
  }
}

tabList.setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  tab.setAttribute("role", "tab");
  panels[index].setAttribute("role", "tabpanel");
  panels[index].setAttribute("aria-labelledby", tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener("click", () => selectTab(index));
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
    selectTab(next, true);
  });
});

selectTab(0);
tabList.hidden = false;

const languagePicker = document.querySelector(".language-picker");
languagePicker.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && languagePicker.open) {
    languagePicker.open = false;
    languagePicker.querySelector("summary").focus();
  }
});
document.addEventListener("click", (event) => {
  if (languagePicker.open && !languagePicker.contains(event.target)) {
    languagePicker.open = false;
  }
});
