(() => {
  const CANVAS_SIZE = 2000;
  const CIRCLE_CX = 1000;
  const CIRCLE_CY = 1000;
  const CLIP_RADIUS = 668;
  const DEFAULT_FIT_DIAMETER = 1360;

  const canvas = document.getElementById("frameCanvas");
  const ctx = canvas.getContext("2d");

  const dropZone = document.getElementById("dropZone");
  const emptyOverlay = document.getElementById("emptyOverlay");
  const photoInput = document.getElementById("photoInput");
  const uploadBtn = document.getElementById("uploadBtn");
  const uploadBtnText = document.getElementById("uploadBtnText");
  const fileStatus = document.getElementById("fileStatus");

  const zoomRange = document.getElementById("zoomRange");
  const zoomValue = document.getElementById("zoomValue");
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomOutBtn = document.getElementById("zoomOutBtn");

  const rotateRange = document.getElementById("rotateRange");
  const rotateValue = document.getElementById("rotateValue");
  const rotateLeftBtn = document.getElementById("rotateLeftBtn");
  const rotateRightBtn = document.getElementById("rotateRightBtn");
  const flipBtn = document.getElementById("flipBtn");
  const resetBtn = document.getElementById("resetBtn");
  const safeGuideToggle = document.getElementById("safeGuideToggle");

  const downloadBtn = document.getElementById("downloadBtn");
  const fbShareBtn = document.getElementById("fbShareBtn");
  const shareBtn = document.getElementById("shareBtn");
  const previewModalBtn = document.getElementById("previewModalBtn");
  const newCaptionBtn = document.getElementById("newCaptionBtn");
  const copyCaptionBtn = document.getElementById("copyCaptionBtn");
  const captionText = document.getElementById("captionText");

  const FEST_CAPTIONS = [
    "Gearing up for Dr. M I Patwari National Fest 2027 at DIU on 23–24 January! Who else is joining? 🎉🚀 #NationalFest2027 #DIU #DIUFest2027",
    "Big ideas, bold code, and unstoppable energy — see you at Dr. M I Patwari National Fest 2027 (23–24 Jan) at Dhaka International University! 💻✨ #DIU #NationalFest2027",
    "Framed and ready! Counting down the days to Dr. M I Patwari National Fest 2027 at DIU on 23–24 January. 🔥🎓 #DrMIPatwariNationalFest #DIU2027",
    "Innovation meets celebration this 23–24 January! Proud to represent at Dr. M I Patwari National Fest 2027, DIU. 🏆⚡ #NationalFest2027 #DIU",
    "Two days of tech, talent, and teamwork await! Catch me at Dr. M I Patwari National Fest 2027 — 23–24 January at DIU. 🙌💜 #DIUFest2027 #NationalFest2027",
    "Ready to learn, compete, and make memories at Dr. M I Patwari National Fest 2027! Mark your calendar: 23–24 January at Dhaka International University. 🌟🎯 #DIU",
    "New frame, full excitement! Joining the biggest campus celebration — Dr. M I Patwari National Fest 2027 (23–24 January) at DIU! 🥳📸 #NationalFest2027 #DIU",
    "From circuits to code to campus vibes — Dr. M I Patwari National Fest 2027 is almost here! See you on 23–24 Jan at DIU. 🤖💡 #DIUFest2027 #NationalFest2027",
    "Locked in for 23–24 January! Thrilled to be part of Dr. M I Patwari National Fest 2027 at Dhaka International University. 🚀🔥 #NationalFest2027 #DIU",
    "Proud moment, great community! Let's make Dr. M I Patwari National Fest 2027 unforgettable this 23–24 January at DIU. 💙🏆 #DIU #NationalFest2027",
  ];
  let lastCaptionIndex = -1;

  function pickRandomCaption() {
    let idx = Math.floor(Math.random() * FEST_CAPTIONS.length);
    if (FEST_CAPTIONS.length > 1 && idx === lastCaptionIndex) {
      idx = (idx + 1 + Math.floor(Math.random() * (FEST_CAPTIONS.length - 1))) % FEST_CAPTIONS.length;
    }
    lastCaptionIndex = idx;
    const chosen = FEST_CAPTIONS[idx];
    captionText.textContent = chosen;
    fbModalCaption.textContent = chosen;
    updateFacebookLink(chosen);
  }

  function updateFacebookLink(caption) {
    const isPublicHttp =
      (window.location.protocol === "http:" || window.location.protocol === "https:") &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1";

    fbOpenLink.href = isPublicHttp
      ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}&quote=${encodeURIComponent(caption)}`
      : "https://www.facebook.com/";
  }

  function copyTextSyncFirst(text) {
    let copied = false;
    try {
      fallbackCopy(text);
      copied = true;
    } catch {
      copied = false;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return Promise.resolve(true);
    }
    return copied ? Promise.resolve(true) : Promise.reject(new Error("Copy failed"));
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) {
      throw new Error("Copy failed");
    }
  }

  const previewModal = document.getElementById("previewModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const previewResultImg = document.getElementById("previewResultImg");
  const modalDownloadLink = document.getElementById("modalDownloadLink");

  const fbModal = document.getElementById("fbModal");
  const closeFbModalBtn = document.getElementById("closeFbModalBtn");
  const fbCopiedBanner = document.getElementById("fbCopiedBanner");
  const fbModalCaption = document.getElementById("fbModalCaption");
  const fbModalNewCaptionBtn = document.getElementById("fbModalNewCaptionBtn");
  const fbModalCopyBtn = document.getElementById("fbModalCopyBtn");
  const fbModalDownloadBtn = document.getElementById("fbModalDownloadBtn");
  const fbOpenLink = document.getElementById("fbOpenLink");
  const toastEl = document.getElementById("toast");

  const frameImg = new Image();
  let frameReady = false;

  const state = {
    photoImg: null,
    baseScale: 1,
    zoom: 1,
    rotationDeg: 0,
    flipX: false,
    offsetX: 0,
    offsetY: 0,
    showSafeGuide: false,
  };

  // Active pointer tracking for mouse/touch pan & pinch-zoom
  const pointers = new Map();
  let lastPinchDist = null;
  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2600);
  }

  function setControlsEnabled(enabled) {
    const controls = [
      zoomRange,
      zoomInBtn,
      zoomOutBtn,
      rotateRange,
      rotateLeftBtn,
      rotateRightBtn,
      flipBtn,
      resetBtn,
      downloadBtn,
      previewModalBtn,
      shareBtn,
    ];
    controls.forEach((el) => {
      el.disabled = !enabled;
    });
  }

  function syncSliders() {
    const zoomPct = Math.round(state.zoom * 100);
    zoomRange.value = String(zoomPct);
    zoomValue.textContent = `${zoomPct}%`;

    const rot = Math.round(state.rotationDeg);
    rotateRange.value = String(rot);
    rotateValue.textContent = `${rot}°`;
  }

  function resetTransform() {
    state.zoom = 1;
    state.rotationDeg = 0;
    state.flipX = false;
    state.offsetX = 0;
    state.offsetY = 0;
    syncSliders();
    render();
  }

  function drawScene(targetCtx, includeGuide) {
    targetCtx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 1. Background fill behind user photo (visible while dragging past edges)
    targetCtx.fillStyle = "#ffffff";
    targetCtx.beginPath();
    targetCtx.arc(CIRCLE_CX, CIRCLE_CY, CLIP_RADIUS, 0, Math.PI * 2);
    targetCtx.fill();

    // 2. User photo clipped to circle
    if (state.photoImg) {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(CIRCLE_CX, CIRCLE_CY, CLIP_RADIUS, 0, Math.PI * 2);
      targetCtx.clip();

      targetCtx.translate(CIRCLE_CX + state.offsetX, CIRCLE_CY + state.offsetY);
      targetCtx.rotate((state.rotationDeg * Math.PI) / 180);
      const scale = state.baseScale * state.zoom;
      targetCtx.scale(state.flipX ? -scale : scale, scale);

      targetCtx.drawImage(
        state.photoImg,
        -state.photoImg.width / 2,
        -state.photoImg.height / 2
      );
      targetCtx.restore();
    }

    // 3. Transparent frame PNG drawn on top
    if (frameReady) {
      targetCtx.drawImage(frameImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }

    // 4. Optional preview-only face safe-zone guide
    if (includeGuide && state.showSafeGuide) {
      targetCtx.save();
      targetCtx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      targetCtx.lineWidth = 7;
      targetCtx.setLineDash([26, 18]);
      targetCtx.beginPath();
      targetCtx.ellipse(CIRCLE_CX, 850, 340, 380, 0, 0, Math.PI * 2);
      targetCtx.stroke();

      targetCtx.fillStyle = "rgba(20, 4, 44, 0.75)";
      targetCtx.beginPath();
      targetCtx.roundRect(CIRCLE_CX - 280, 410, 560, 76, 38);
      targetCtx.fill();

      targetCtx.fillStyle = "#ffffff";
      targetCtx.font = "600 38px Inter, sans-serif";
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "middle";
      targetCtx.fillText("Face Safe Zone", CIRCLE_CX, 448);
      targetCtx.restore();
    }
  }

  function render() {
    drawScene(ctx, true);
  }

  function loadPhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Please select a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.photoImg = img;
        const minSide = Math.min(img.width, img.height);
        state.baseScale = DEFAULT_FIT_DIAMETER / minSide;
        emptyOverlay.hidden = true;
        setControlsEnabled(true);
        uploadBtnText.textContent = "Change Photo";
        fileStatus.textContent = `Loaded: ${file.name} (${img.width}×${img.height})`;
        pickRandomCaption();
        resetTransform();
        showToast("Photo loaded! Drag or zoom to adjust.");
      };
      img.onerror = () => {
        showToast("Could not decode that image. Try another photo.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function renderExportCanvas() {
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = CANVAS_SIZE;
    exportCanvas.height = CANVAS_SIZE;
    const exportCtx = exportCanvas.getContext("2d");
    drawScene(exportCtx, false);
    return exportCanvas;
  }

  function getExportDataUrl() {
    const exportCanvas = renderExportCanvas();
    return exportCanvas.toDataURL("image/png");
  }

  function getExportBlob() {
    return new Promise((resolve, reject) => {
      try {
        const exportCanvas = renderExportCanvas();
        exportCanvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Canvas export failed"));
          }
        }, "image/png");
      } catch (err) {
        reject(err);
      }
    });
  }

  function handleExportError(err) {
    console.error(err);
    if (err && err.name === "SecurityError") {
      showToast("Open via a web server (http/https) to export PNG.");
    } else {
      showToast("Export failed. Try 'Open Save Preview' instead.");
    }
  }

  // Load frame.png (use inline data URL on file:// so canvas export never taints locally)
  const useInlineData =
    window.location.protocol === "file:" && typeof window.FRAME_DATA_URL === "string";

  frameImg.onload = () => {
    frameReady = true;
    render();
  };
  frameImg.onerror = () => {
    if (!useInlineData && typeof window.FRAME_DATA_URL === "string" && frameImg.src !== window.FRAME_DATA_URL) {
      frameImg.src = window.FRAME_DATA_URL;
      return;
    }
    showToast("Could not load frame.png. Keep frame.png in the same folder.");
  };
  frameImg.src = useInlineData ? window.FRAME_DATA_URL : "frame.png";

  // File input & upload buttons
  uploadBtn.addEventListener("click", () => photoInput.click());
  emptyOverlay.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      loadPhotoFile(file);
    }
    photoInput.value = "";
  });

  // Drag & drop file onto canvas
  ["dragenter", "dragover"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });
  ["dragleave", "drop"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });
  dropZone.addEventListener("drop", (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) {
      loadPhotoFile(file);
    }
  });

  // Pointer drag & pinch-to-zoom on canvas
  function getCanvasScaleFactor() {
    const rect = canvas.getBoundingClientRect();
    return rect.width > 0 ? CANVAS_SIZE / rect.width : 1;
  }

  function getPinchDistance() {
    const pts = Array.from(pointers.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.photoImg) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      lastPinchDist = getPinchDistance();
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.photoImg || !pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const curr = { x: e.clientX, y: e.clientY };

    if (pointers.size === 1) {
      const factor = getCanvasScaleFactor();
      state.offsetX += (curr.x - prev.x) * factor;
      state.offsetY += (curr.y - prev.y) * factor;
      pointers.set(e.pointerId, curr);
      render();
    } else if (pointers.size === 2) {
      pointers.set(e.pointerId, curr);
      const dist = getPinchDistance();
      if (lastPinchDist && dist) {
        const ratio = dist / lastPinchDist;
        state.zoom = Math.min(3.5, Math.max(0.25, state.zoom * ratio));
        syncSliders();
        render();
      }
      lastPinchDist = dist;
    }
  });

  function clearPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) {
      lastPinchDist = null;
    }
  }

  canvas.addEventListener("pointerup", clearPointer);
  canvas.addEventListener("pointercancel", clearPointer);

  // Mouse wheel zoom
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.photoImg) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.06 : 0.94;
      state.zoom = Math.min(3.5, Math.max(0.25, state.zoom * delta));
      syncSliders();
      render();
    },
    { passive: false }
  );

  // Slider & button controls
  zoomRange.addEventListener("input", () => {
    state.zoom = Number(zoomRange.value) / 100;
    zoomValue.textContent = `${zoomRange.value}%`;
    render();
  });

  function stepZoom(deltaPct) {
    const nextPct = Math.min(350, Math.max(25, Math.round(state.zoom * 100) + deltaPct));
    state.zoom = nextPct / 100;
    syncSliders();
    render();
  }

  zoomInBtn.addEventListener("click", () => stepZoom(10));
  zoomOutBtn.addEventListener("click", () => stepZoom(-10));

  rotateRange.addEventListener("input", () => {
    state.rotationDeg = Number(rotateRange.value);
    rotateValue.textContent = `${rotateRange.value}°`;
    render();
  });

  function normalizeAngle(deg) {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    return a === -180 ? 180 : a;
  }

  rotateLeftBtn.addEventListener("click", () => {
    state.rotationDeg = normalizeAngle(state.rotationDeg - 90);
    syncSliders();
    render();
  });

  rotateRightBtn.addEventListener("click", () => {
    state.rotationDeg = normalizeAngle(state.rotationDeg + 90);
    syncSliders();
    render();
  });

  flipBtn.addEventListener("click", () => {
    state.flipX = !state.flipX;
    render();
  });

  resetBtn.addEventListener("click", () => {
    resetTransform();
    showToast("Position reset.");
  });

  safeGuideToggle.addEventListener("change", () => {
    state.showSafeGuide = safeGuideToggle.checked;
    render();
  });

  // Download PNG
  async function downloadFramedPng() {
    if (!state.photoImg) {
      showToast("Upload a photo first to download your frame.");
      return;
    }
    try {
      const blob = await getExportBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "national-fest-2027-frame.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("Frame downloaded!");
    } catch (err) {
      handleExportError(err);
    }
  }

  downloadBtn.addEventListener("click", downloadFramedPng);
  fbModalDownloadBtn.addEventListener("click", downloadFramedPng);

  // Web Share API (if supported)
  if (navigator.share) {
    shareBtn.hidden = false;
  }

  shareBtn.addEventListener("click", async () => {
    if (!state.photoImg) return;
    const caption = captionText.textContent.trim();
    copyTextSyncFirst(caption).catch(() => {});

    try {
      const blob = await getExportBlob();
      const file = new File([blob], "national-fest-2027-frame.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Dr. M I Patwari National Fest 2027",
          text: caption,
          files: [file],
        });
      } else {
        const shareData = {
          title: "Dr. M I Patwari National Fest 2027",
          text: caption,
        };
        if (window.location.protocol === "http:" || window.location.protocol === "https:") {
          shareData.url = window.location.href;
        }
        await navigator.share(shareData);
      }
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("Caption copied! Use Download + Share on Facebook.");
      }
    }
  });

  // Save Preview Modal (great fallback for Messenger / Facebook webviews)
  previewModalBtn.addEventListener("click", () => {
    if (!state.photoImg) return;
    try {
      const dataUrl = getExportDataUrl();
      previewResultImg.src = dataUrl;
      modalDownloadLink.href = dataUrl;
      previewModal.hidden = false;
    } catch (err) {
      handleExportError(err);
    }
  });

  closeModalBtn.addEventListener("click", () => {
    previewModal.hidden = true;
  });

  previewModal.addEventListener("click", (e) => {
    if (e.target === previewModal) {
      previewModal.hidden = true;
    }
  });

  // Randomize caption on load & button click
  pickRandomCaption();

  newCaptionBtn.addEventListener("click", () => {
    pickRandomCaption();
    showToast("Generated a new random caption!");
  });

  // Copy Caption
  async function handleCopyCaption() {
    const text = captionText.textContent.trim();
    try {
      await copyTextSyncFirst(text);
      showToast("Caption copied to clipboard!");
      return true;
    } catch {
      showToast("Could not copy automatically—select and copy the text.");
      return false;
    }
  }

  copyCaptionBtn.addEventListener("click", handleCopyCaption);
  fbModalCopyBtn.addEventListener("click", handleCopyCaption);

  fbModalNewCaptionBtn.addEventListener("click", () => {
    pickRandomCaption();
    handleCopyCaption();
  });

  // Share on Facebook with caption
  fbShareBtn.addEventListener("click", async () => {
    const caption = captionText.textContent.trim();
    const copied = await copyTextSyncFirst(caption).catch(() => false);
    fbModalCaption.textContent = caption;
    updateFacebookLink(caption);
    fbCopiedBanner.hidden = !copied;
    fbModalDownloadBtn.disabled = !state.photoImg;
    fbModalDownloadBtn.textContent = state.photoImg
      ? "1. Download Frame (PNG)"
      : "1. Upload a photo first to download";
    fbModal.hidden = false;
  });

  closeFbModalBtn.addEventListener("click", () => {
    fbModal.hidden = true;
  });

  fbModal.addEventListener("click", (e) => {
    if (e.target === fbModal) {
      fbModal.hidden = true;
    }
  });
})();
