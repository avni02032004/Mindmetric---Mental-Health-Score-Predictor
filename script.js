// The backend URL from the project brief. Keep the API running on port 2200.
const API_URL = "http://127.0.0.1:2200/predict";

const form = document.getElementById("prediction-form");
const submitButton = document.getElementById("submit-button");
const formError = document.getElementById("form-error");
const emptyResult = document.getElementById("empty-result");
const loadingResult = document.getElementById("loading-result");
const successResult = document.getElementById("success-result");
const resultStatus = document.getElementById("result-status");
const scoreValue = document.getElementById("score-value");
const resetButton = document.getElementById("reset-button");

function showState(state) {
  emptyResult.hidden = state !== "empty";
  loadingResult.hidden = state !== "loading";
  successResult.hidden = state !== "success";
  resultStatus.textContent = state === "loading" ? "GENERATING YOUR RESULT" :
    state === "success" ? "CHECK-IN COMPLETE" : "YOUR RESULT";
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function hideError() {
  formError.textContent = "";
  formError.hidden = true;
}

function buildPayload(formData) {
  return {
    age: Number(formData.get("age")),
    gender: formData.get("gender"),
    country: formData.get("country").trim(),
    academic_level: formData.get("academic_level"),
    most_used_platform: formData.get("most_used_platform"),
    purpose_of_use: formData.get("purpose_of_use"),
    avg_daily_usage_hours: Number(formData.get("avg_daily_usage_hours")),
    daily_unlocks: Number(formData.get("daily_unlocks")),
    study_hours: Number(formData.get("study_hours")),
    physical_activity_hours: Number(formData.get("physical_activity_hours")),
    sleep_hours_per_night: Number(formData.get("sleep_hours_per_night")),
    stress_level: formData.get("stress_level")
  };
}

function validatePayload(data) {
  if (!Number.isInteger(data.age) || data.age < 10 || data.age > 100) {
    return "Please enter an age between 10 and 100.";
  }
  if (!Number.isInteger(data.daily_unlocks) || data.daily_unlocks < 0) {
    return "Daily unlocks must be a whole number (0 or more).";
  }
  const hourFields = [
    ["Average daily usage", data.avg_daily_usage_hours],
    ["Study hours", data.study_hours],
    ["Physical activity hours", data.physical_activity_hours],
    ["Sleep hours", data.sleep_hours_per_night]
  ];
  for (const [label, value] of hourFields) {
    if (!Number.isFinite(value) || value < 0 || value > 24) {
      return `${label} must be between 0 and 24 hours.`;
    }
  }
  if (!data.country) return "Please enter your country.";
  return "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideError();

  if (!form.reportValidity()) return;

  const payload = buildPayload(new FormData(form));
  const validationMessage = validatePayload(payload);
  if (validationMessage) {
    showError(validationMessage);
    return;
  }

  submitButton.disabled = true;
  submitButton.querySelector(".button-label").textContent = "Generating...";
  showState("loading");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text();
    let result = {};
    try {
      result = responseText ? JSON.parse(responseText) : {};
    } catch {
      throw new Error(`The server returned an unreadable response (HTTP ${response.status}).`);
    }

    if (!response.ok) {
      const detail = typeof result.detail === "string"
        ? result.detail
        : Array.isArray(result.detail)
          ? result.detail.map(item => item.msg || JSON.stringify(item)).join("; ")
          : `Request failed with HTTP ${response.status}.`;
      throw new Error(detail);
    }

    const score = Number(result.predicted_mental_health_score);
    if (!Number.isFinite(score)) {
      throw new Error("The API response did not contain a valid predicted_mental_health_score.");
    }

    scoreValue.textContent = score.toFixed(2);
    showState("success");
  } catch (error) {
    showState("empty");
    const isNetworkError = error instanceof TypeError;
    showError(isNetworkError
      ? "Couldn't connect to the API. Make sure FastAPI is running at http://127.0.0.1:2200 and that CORS is enabled."
      : error.message);
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector(".button-label").textContent = "Generate my score";
  }
});

resetButton.addEventListener("click", () => {
  form.reset();
  hideError();
  scoreValue.textContent = "—";
  showState("empty");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});
