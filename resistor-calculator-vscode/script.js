const COLOURS = {
  black:  { digit: 0, multiplier: 1, tolerance: null, hex: "#1c1c1c", label: "Black" },
  brown:  { digit: 1, multiplier: 10, tolerance: "±1%", hex: "#7b3f00", label: "Brown" },
  red:    { digit: 2, multiplier: 100, tolerance: "±2%", hex: "#c0392b", label: "Red" },
  orange: { digit: 3, multiplier: 1e3, tolerance: null, hex: "#e67e22", label: "Orange" },
  yellow: { digit: 4, multiplier: 1e4, tolerance: null, hex: "#f4d03f", label: "Yellow" },
  green:  { digit: 5, multiplier: 1e5, tolerance: "±0.5%", hex: "#1e8449", label: "Green" },
  blue:   { digit: 6, multiplier: 1e6, tolerance: "±0.25%", hex: "#2471a3", label: "Blue" },
  violet: { digit: 7, multiplier: 1e7, tolerance: "±0.1%", hex: "#7d3c98", label: "Violet" },
  grey:   { digit: 8, multiplier: 1e8, tolerance: "±0.05%", hex: "#717d7e", label: "Grey" },
  white:  { digit: 9, multiplier: 1e9, tolerance: null, hex: "#f0f0f0", label: "White" },
  gold:   { digit: null, multiplier: 0.1, tolerance: "±5%", hex: "#d4af37", label: "Gold" },
  silver: { digit: null, multiplier: 0.01, tolerance: "±10%", hex: "#aab7b8", label: "Silver" }
};

const DIGIT_COLOURS = [
  "black", "brown", "red", "orange", "yellow",
  "green", "blue", "violet", "grey", "white"
];

const MULTIPLIER_COLOURS = [...DIGIT_COLOURS, "gold", "silver"];

const TOLERANCE_COLOURS = [
  "brown", "red", "green", "blue",
  "violet", "grey", "gold", "silver"
];

const STORAGE_KEY = "resistorCalculatorSavedResults";

let bandCount = 4;
let selectedColours = new Array(bandCount).fill(null);
let savedResults = [];

/* -------------------- Band configuration -------------------- */

function getBandConfiguration(numberOfBands) {
  if (numberOfBands === 3) {
    return [
      { label: "Band 1", type: "digit", colours: DIGIT_COLOURS },
      { label: "Band 2", type: "digit", colours: DIGIT_COLOURS },
      { label: "Multiplier", type: "multiplier", colours: MULTIPLIER_COLOURS }
    ];
  }

  if (numberOfBands === 4) {
    return [
      { label: "Band 1", type: "digit", colours: DIGIT_COLOURS },
      { label: "Band 2", type: "digit", colours: DIGIT_COLOURS },
      { label: "Multiplier", type: "multiplier", colours: MULTIPLIER_COLOURS },
      { label: "Tolerance", type: "tolerance", colours: TOLERANCE_COLOURS }
    ];
  }

  return [
    { label: "Band 1", type: "digit", colours: DIGIT_COLOURS },
    { label: "Band 2", type: "digit", colours: DIGIT_COLOURS },
    { label: "Band 3", type: "digit", colours: DIGIT_COLOURS },
    { label: "Multiplier", type: "multiplier", colours: MULTIPLIER_COLOURS },
    { label: "Tolerance", type: "tolerance", colours: TOLERANCE_COLOURS }
  ];
}

function setBandCount(numberOfBands) {
  bandCount = numberOfBands;
  selectedColours = new Array(numberOfBands).fill(null);

  document.querySelectorAll(".band-tab").forEach((button) => {
    button.classList.toggle(
      "active",
      Number(button.dataset.bands) === numberOfBands
    );
  });

  renderBandPickers();
  updateResistorSvg();
  calculateResistance();
}

function renderBandPickers() {
  const configuration = getBandConfiguration(bandCount);
  const bandsRow = document.getElementById("bands-row");

  bandsRow.innerHTML = configuration.map((band, index) => {
    const selected = selectedColours[index];
    const selectedData = selected ? COLOURS[selected] : null;

    const swatches = band.colours.map((colourName) => {
      const colour = COLOURS[colourName];
      const pickedClass = selected === colourName ? " picked" : "";

      return `
        <button
          class="swatch${pickedClass}"
          type="button"
          data-index="${index}"
          data-colour="${colourName}"
          style="background:${colour.hex}"
          title="${colour.label}"
          aria-label="Select ${colour.label}">
        </button>
      `;
    }).join("");

    return `
      <div class="band-card${selected ? " active-card" : ""}">
        <div class="band-card-label">${band.label}</div>

        <div
          class="sel-circle"
          style="background:${selectedData ? selectedData.hex : "#21262d"}">
        </div>

        <div class="sel-name">
          ${selectedData ? selectedData.label : "—"}
        </div>

        <div class="color-grid">
          ${swatches}
        </div>
      </div>
    `;
  }).join("");

  document.querySelectorAll(".swatch").forEach((swatch) => {
    swatch.addEventListener("click", () => {
      const index = Number(swatch.dataset.index);
      const colour = swatch.dataset.colour;
      pickColour(index, colour);
    });
  });
}

function pickColour(index, colour) {
  selectedColours[index] = colour;
  renderBandPickers();
  updateResistorSvg();
  calculateResistance();
}

/* -------------------- Resistance calculation -------------------- */

function formatResistance(ohms) {
  if (ohms >= 1e9) {
    return `${removeTrailingZeros(ohms / 1e9)} GΩ`;
  }

  if (ohms >= 1e6) {
    return `${removeTrailingZeros(ohms / 1e6)} MΩ`;
  }

  if (ohms >= 1e3) {
    return `${removeTrailingZeros(ohms / 1e3)} kΩ`;
  }

  return `${removeTrailingZeros(ohms)} Ω`;
}

function removeTrailingZeros(value) {
  return Number(value.toPrecision(4)).toString();
}

function formatMultiplier(multiplier) {
  if (multiplier >= 1e9) return `${multiplier / 1e9}G`;
  if (multiplier >= 1e6) return `${multiplier / 1e6}M`;
  if (multiplier >= 1e3) return `${multiplier / 1e3}K`;
  return multiplier.toString();
}

function getCurrentResult() {
  const configuration = getBandConfiguration(bandCount);
  const digits = [];
  let multiplier = 1;
  let tolerance = null;

  configuration.forEach((band, index) => {
    const colour = COLOURS[selectedColours[index]];

    if (band.type === "digit") {
      digits.push(colour.digit);
    } else if (band.type === "multiplier") {
      multiplier = colour.multiplier;
    } else if (band.type === "tolerance") {
      tolerance = colour.tolerance;
    }
  });

  const resistance = Number(digits.join("")) * multiplier;

  return {
    resistance,
    digits,
    multiplier,
    tolerance
  };
}

function calculateResistance() {
  const valueElement = document.getElementById("res-val");
  const formulaElement = document.getElementById("res-formula");
  const toleranceElement = document.getElementById("res-tol");
  const saveButton = document.getElementById("save-btn");

  const allSelected = selectedColours.every((colour) => colour !== null);

  if (!allSelected) {
    valueElement.textContent = "—";
    formulaElement.textContent = "";
    toleranceElement.textContent = "Select all band colours to calculate";
    saveButton.disabled = true;
    return;
  }

  const result = getCurrentResult();

  valueElement.textContent = formatResistance(result.resistance);
  formulaElement.textContent =
    `${result.digits.join("")} × ${formatMultiplier(result.multiplier)} = ` +
    formatResistance(result.resistance);

  toleranceElement.textContent = result.tolerance
    ? `Tolerance: ${result.tolerance}`
    : "No tolerance band";

  saveButton.disabled = false;
}

/* -------------------- SVG resistor -------------------- */

function getBandPositions(numberOfBands) {
  if (numberOfBands === 3) return [130, 225, 320];
  if (numberOfBands === 4) return [120, 185, 255, 325];
  return [115, 165, 215, 268, 320];
}

function updateResistorSvg() {
  const group = document.getElementById("bands-g");
  group.innerHTML = "";

  getBandPositions(bandCount).forEach((xPosition, index) => {
    const rectangle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "rect"
    );

    rectangle.setAttribute("x", xPosition);
    rectangle.setAttribute("y", "18");
    rectangle.setAttribute("width", "22");
    rectangle.setAttribute("height", "66");
    rectangle.setAttribute(
      "fill",
      selectedColours[index]
        ? COLOURS[selectedColours[index]].hex
        : "#c8b07844"
    );

    if (selectedColours[index] === "white") {
      rectangle.setAttribute("stroke", "#aaaaaa");
    }

    group.appendChild(rectangle);
  });
}

/* -------------------- Image preview -------------------- */

function loadImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Please select an image file", "err");
    return;
  }

  const reader = new FileReader();

  reader.onload = (event) => {
    document.getElementById("img-preview").src = event.target.result;
    document.getElementById("img-preview-wrap").style.display = "block";
  };

  reader.readAsDataURL(file);
}

function removeImage() {
  document.getElementById("img-preview").src = "";
  document.getElementById("img-preview-wrap").style.display = "none";
  document.getElementById("file-input").value = "";
}

/* -------------------- Saved results -------------------- */

function loadSavedResults() {
  try {
    const storedResults = localStorage.getItem(STORAGE_KEY);
    savedResults = storedResults ? JSON.parse(storedResults) : [];
  } catch (error) {
    console.error("Unable to load saved results:", error);
    savedResults = [];
  }

  renderSavedResults();
}

function storeSavedResults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedResults));
}

function saveCurrentResult() {
  const result = getCurrentResult();

  savedResults.unshift({
    id: Date.now(),
    bandCount,
    colours: [...selectedColours],
    value: formatResistance(result.resistance),
    tolerance: result.tolerance,
    date: new Date().toLocaleString("en-SG", {
      dateStyle: "short",
      timeStyle: "short"
    })
  });

  if (savedResults.length > 30) {
    savedResults.pop();
  }

  storeSavedResults();
  renderSavedResults();
  showToast("Result saved!");
}

function deleteSavedResult(id) {
  savedResults = savedResults.filter((result) => result.id !== id);
  storeSavedResults();
  renderSavedResults();
}

function clearAllResults() {
  if (savedResults.length === 0) {
    return;
  }

  savedResults = [];
  storeSavedResults();
  renderSavedResults();
  showToast("All results cleared", "err");
}

function renderSavedResults() {
  const savedList = document.getElementById("saved-list");

  if (savedResults.length === 0) {
    savedList.innerHTML = '<div class="empty">No saved results yet</div>';
    return;
  }

  savedList.innerHTML = savedResults.map((result) => {
    const colourDots = result.colours.map((colourName) => {
      const border = colourName === "white"
        ? "border:1px solid #555;"
        : "";

      return `
        <div
          class="si-dot"
          style="background:${COLOURS[colourName].hex};${border}">
        </div>
      `;
    }).join("");

    return `
      <div class="saved-item">
        <div>
          <div class="si-val">
            ${result.value}
            ${result.tolerance
              ? `<span style="color:#8b949e;font-size:.8rem">
                   ${result.tolerance}
                 </span>`
              : ""}
          </div>

          <div class="si-meta">
            ${result.bandCount}-band · ${result.date}
          </div>
        </div>

        <div class="si-right">
          <div class="si-bands">${colourDots}</div>

          <button
            class="del-btn"
            type="button"
            data-delete-id="${result.id}"
            aria-label="Delete saved result">
            ✕
          </button>
        </div>
      </div>
    `;
  }).join("");

  document.querySelectorAll("[data-delete-id]").forEach((button) => {
    button.addEventListener("click", () => {
      deleteSavedResult(Number(button.dataset.deleteId));
    });
  });
}

/* -------------------- Toast -------------------- */

function showToast(message, type = "") {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.className = `toast show${type ? ` ${type}` : ""}`;

  clearTimeout(toast.hideTimer);

  toast.hideTimer = setTimeout(() => {
    toast.className = "toast";
  }, 2200);
}

/* -------------------- Event listeners -------------------- */

const uploadBox = document.getElementById("upload-box");
const fileInput = document.getElementById("file-input");
const chooseImageButton = document.getElementById("choose-image-btn");

chooseImageButton.addEventListener("click", (event) => {
  event.stopPropagation();
  fileInput.click();
});

uploadBox.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", () => {
  loadImage(fileInput.files[0]);
});

uploadBox.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadBox.classList.add("drag");
});

uploadBox.addEventListener("dragleave", () => {
  uploadBox.classList.remove("drag");
});

uploadBox.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadBox.classList.remove("drag");
  loadImage(event.dataTransfer.files[0]);
});

document.getElementById("remove-image-btn").addEventListener("click", removeImage);

document.querySelectorAll(".band-tab").forEach((button) => {
  button.addEventListener("click", () => {
    setBandCount(Number(button.dataset.bands));
  });
});

document.getElementById("save-btn").addEventListener("click", saveCurrentResult);
document.getElementById("clear-all-btn").addEventListener("click", clearAllResults);

/* -------------------- Start application -------------------- */

setBandCount(4);
loadSavedResults();
