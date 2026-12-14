const panel = document.querySelector("#settings");
const soundSwitch = document.querySelector("#sound");

const settings = getSettings();

function checkSaved(name) {
  const radio = panel.querySelector(`input[name="${name}"][value="${settings[name]}"]`);
  if (radio) radio.checked = true;
}

checkSaved("theme");
checkSaved("fontSize");
soundSwitch.setAttribute("aria-checked", settings.sound);

panel.addEventListener("change", (event) => {
  const { name, value } = event.target;
  saveSettings({ [name]: value });
});

soundSwitch.addEventListener("click", () => {
  const sound = soundSwitch.getAttribute("aria-checked") !== "true";

  soundSwitch.setAttribute("aria-checked", sound);
  saveSettings({ sound });

  if (sound) playKeySound("j");
});
