// Flip through the versions. The radio buttons bring arrow keys with them.
const frames = document.querySelectorAll(".frame");
document.querySelectorAll('input[name="version"]').forEach((input, index) => {
  const show = () =>
    frames.forEach((frame, i) => {
      frame.hidden = i !== index;
    });
  input.addEventListener("change", show);
  // Browsers can restore the choice after a reload.
  if (input.checked) show();
});

// Mark the section being read in the list of chapters.
const list = document.querySelector("nav ol");
const links = [...list.querySelectorAll("a")];
const sections = links.map((link) => document.querySelector(link.hash));
let current;
function mark() {
  const atEnd = scrollY + innerHeight >= document.body.scrollHeight - 4;
  const passed = sections.findLastIndex(
    (section) => section.getBoundingClientRect().top < innerHeight * 0.35,
  );
  const link = links[atEnd ? links.length - 1 : Math.max(passed, 0)];
  if (link === current) return;
  current?.removeAttribute("aria-current");
  current = link;
  link.setAttribute("aria-current", "true");
  // Keep it in view where the list is a row.
  list.scrollLeft = link.parentElement.offsetLeft - 16;
}
addEventListener("scroll", mark, { passive: true });
addEventListener("resize", mark);
mark();

const viewer = document.getElementById("viewer");
document.querySelectorAll(".zoom").forEach((button) => {
  button.addEventListener("click", () => {
    const source = button.querySelector("img");
    const image = viewer.querySelector("img");
    image.src = source.src;
    image.alt = source.alt;
    viewer.showModal();
  });
});
viewer.addEventListener("click", () => viewer.close());
