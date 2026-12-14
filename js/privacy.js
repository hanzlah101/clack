const clearButton = document.querySelector("#clear-data");
const clearStatus = document.querySelector("#clear-status");

clearButton.addEventListener("click", () => {
  const confirmed = confirm("Delete all saved test results? This cannot be undone.");
  if (!confirmed) return;

  const cleared = clearResults();

  clearStatus.textContent = cleared
    ? "All saved results have been deleted."
    : "Your browser blocked the change. Try clearing site data in its settings.";
  clearStatus.hidden = false;
});
