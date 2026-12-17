const videos = [...document.querySelectorAll(".showcase-videos video")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const reducedData = navigator.connection;
const visible = new Map();
let preview = null;
let manualOnly = false;

function stopPreview() {
  const video = preview;
  preview = null;
  video?.pause();
}

function updatePreview() {
  if (manualOnly || reducedMotion.matches || reducedData?.saveData || document.hidden) {
    stopPreview();
    return;
  }
  // Use a lower exit threshold so small scrolls do not toggle playback.
  if (preview && visible.get(preview) >= 0.35) return;
  stopPreview();

  const video = videos.find(video => visible.get(video) >= 0.6 && !video.ended && !video.error);
  if (!video) return;

  video.muted = true;
  preview = video;
  video.play().catch(error => {
    if (preview !== video) return;
    preview = null;
    manualOnly = true;
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      console.warn("Could not start the IncredibAle preview.", error);
    }
  });
}

function useManualControls(video) {
  manualOnly = true;
  if (preview === video) preview = null;
  else stopPreview();
}

for (const video of videos) {
  video.addEventListener("play", () => {
    if (video.paused) return;
    if (preview !== video) useManualControls(video);
    for (const other of videos) {
      if (other !== video && !other.paused) other.pause();
    }
  });
  video.addEventListener("pause", () => {
    if (preview === video && video.paused && !video.ended) useManualControls(video);
  });
  video.addEventListener("volumechange", () => {
    if (!video.muted) useManualControls(video);
  });
  video.addEventListener("seeking", () => {
    if (preview === video) useManualControls(video);
  });
  video.addEventListener("enterpictureinpicture", () => useManualControls(video));
  video.addEventListener("webkitbeginfullscreen", () => useManualControls(video));
  video.addEventListener("ended", () => {
    if (preview !== video) return;
    preview = null;
    updatePreview();
  });
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) visible.set(entry.target, entry.intersectionRatio);
    updatePreview();
  }, { threshold: [0.35, 0.6] });

  for (const video of videos) observer.observe(video);
  document.addEventListener("visibilitychange", updatePreview);
  document.addEventListener("fullscreenchange", () => {
    if (videos.includes(document.fullscreenElement)) useManualControls(document.fullscreenElement);
  });
  reducedMotion.addEventListener?.("change", updatePreview);
  reducedData?.addEventListener?.("change", updatePreview);
}
