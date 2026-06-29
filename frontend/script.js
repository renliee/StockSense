// StockSense - frontend logic
// Vanilla JS pake fetch buat API, localStorage buat history

// Relative path karena BE dan FE di-serve dari domain yang sama
const API_URL = "/predict";

function submitInput() {
  const form = document.getElementById("form");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await handlePredict();
  });
}

async function handlePredict() {
  const holidayRadio = document.querySelector('input[name="holiday_or_promotion"]:checked');
  const holiday = holidayRadio ? parseInt(holidayRadio.value) : 0;

  const payload = {
    store: parseInt(document.getElementById("store").value),
    product: parseInt(document.getElementById("product").value),
    category: parseInt(document.getElementById("category").value),
    region: parseInt(document.getElementById("region").value),
    inventory: parseInt(document.getElementById("inventory").value),
    units_ordered: parseInt(document.getElementById("units_ordered").value),
    demand_forecast: parseInt(document.getElementById("demand_forecast").value),
    price: parseInt(document.getElementById("price").value),
    disc: parseInt(document.getElementById("disc").value),
    weather: parseInt(document.getElementById("weather").value),
    holiday: holiday,
    competitor_pricing: parseInt(document.getElementById("competitor_pricing").value),
    seasonality: parseInt(document.getElementById("seasonality").value),
  };

  // Validasi semua field harus terisi
  for (const [k, v] of Object.entries(payload)) {
    if (Number.isNaN(v)) {
      showError(`Field ${k} kosong atau invalid`);
      return;
    }
  }

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(`Server error: ${res.status}`);

    const result = await res.json();
    displayResult(result);
    saveToHistory(result, payload);
  } catch (err) {
    showError(err.message);
  }
}

function displayResult(result) {
  document.getElementById("result-empty").style.display = "none";
  document.getElementById("result-content").style.display = "block";

  document.getElementById("result-value").textContent = result.prediction.toFixed(2);

  const statusEl = document.getElementById("result-status");
  statusEl.textContent = result.status;
  statusEl.className = "status-badge " + result.status.toUpperCase();

  document.getElementById("result-cover").textContent = result.stock_ratio.toFixed(2);

  // Tampilin threshold dari status
  const thresholdText = result.status === "Understock" ? "< 1.34"
                      : result.status === "Overstock" ? "> 4.06"
                      : "1.34 – 4.06";
  document.getElementById("result-threshold").textContent = thresholdText;
}

function showError(msg) {
  document.getElementById("result-empty").textContent = "Error: " + msg;
  document.getElementById("result-empty").style.display = "block";
  document.getElementById("result-content").style.display = "none";
}

function saveToHistory(result, payload) {
  const history = JSON.parse(localStorage.getItem("predictions") || "[]");
  history.unshift({
    timestamp: new Date().toISOString(),
    storeId: getDropdownText("store"),
    productId: getDropdownText("product"),
    category: getDropdownText("category"),
    inventory: payload.inventory,
    unitsOrdered: payload.units_ordered,
    price: payload.price,
    discount: payload.disc,
    holiday: payload.holiday ? "Yes" : "No",
    prediction: result.prediction,
    stockRatio: result.stock_ratio,
    status: result.status,
  });
  if (history.length > 50) history.length = 50;
  localStorage.setItem("predictions", JSON.stringify(history));
}

function getDropdownText(id) {
  const el = document.getElementById(id);
  if (!el) return "-";
  const opt = el.options[el.selectedIndex];
  return opt ? opt.text : "-";
}

function loadHistory() {
  const tbody = document.getElementById("table");
  if (!tbody) return;

  const history = JSON.parse(localStorage.getItem("predictions") || "[]");

  if (history.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align:center; color:var(--text-mute); padding:24px;">
          Belum ada prediksi tersimpan. Submit form di halaman Predict dulu.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = history.map(h => `
    <tr>
      <td>${h.productId}</td>
      <td>${h.storeId}</td>
      <td>${h.category}</td>
      <td class="numeric">${h.inventory}</td>
      <td class="numeric">${h.unitsOrdered}</td>
      <td class="numeric">${h.price}</td>
      <td class="numeric">${h.discount}%</td>
      <td>${h.holiday}</td>
      <td class="numeric">${h.prediction.toFixed(2)}</td>
      <td class="numeric">${h.stockRatio.toFixed(2)}</td>
      <td><span class="status-text ${h.status.toUpperCase()}">${h.status}</span></td>
    </tr>
  `).join("");
}

function clearHistory() {
  if (confirm("Hapus semua history prediksi?")) {
    localStorage.removeItem("predictions");
    loadHistory();
  }
}
