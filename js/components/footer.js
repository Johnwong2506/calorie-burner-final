export function renderFooter() {
  const host = document.getElementById('siteFooter');
  if (!host) return;
  host.innerHTML = `
    <div class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div><h3 class="footer-title">Calorie Burner</h3><p>Website to help users manage health, improve physique with exercises, routines and meal suggestions.</p></div>
          <div><h3 class="footer-title">Main Pages</h3><div class="footer-links"><a href="./index.html">Home</a><a href="./exercises.html">Exercises</a><a href="./routine.html">Routine</a></div></div>
          <div><h3 class="footer-title">Utilities</h3><div class="footer-links"><a href="./meals.html">Meals</a><a href="./saved.html">Saved</a></div></div>
        </div>
        <div class="footer-copy">Built with HTML, CSS, JavaScript, wger API and TheMealDB.</div>
      </div>
    </div>`;
}
