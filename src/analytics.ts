declare global {
  interface Window {
    va?: (...args: unknown[]) => void;
    vaq?: unknown[];
  }
}

export function initAnalyticsConsent() {
  const key = "cellular-automata-analytics-consent";
  const promptElement = document.getElementById("analytics-prompt");
  if (!(promptElement instanceof HTMLElement))
    throw new Error("The analytics consent prompt is missing from the page.");
  const settingsButton = document.getElementById("analytics-settings");
  if (!(settingsButton instanceof HTMLButtonElement))
    throw new Error("The analytics settings button is missing from the page.");
  const prompt = promptElement as HTMLElement;
  const settings = settingsButton as HTMLButtonElement;

  let choice: "yes" | "no" | null = null;
  let openedFromSettings = false;
  let scriptLoaded = false;
  let storage: Storage | null = null;

  try {
    storage = window.localStorage;
  } catch (error) {
    console.warn("Analytics consent cannot be saved in local storage.", error);
  }

  function apply(value: string | null) {
    choice = value === "yes" || value === "no" ? value : null;
    prompt.hidden = choice !== null;
    settings.setAttribute("aria-expanded", String(!prompt.hidden));
    if (
      choice !== "yes" ||
      scriptLoaded ||
      location.hostname !== "cbautomata.vercel.app"
    )
      return;

    window.va ||= function (...args: unknown[]) {
      (window.vaq ||= []).push(arguments);
    };
    window.va("beforeSend", (event: unknown) =>
      choice === "yes" ? event : null,
    );
    const script = document.createElement("script");
    script.src = "/_vercel/insights/script.js";
    script.addEventListener("error", () => {
      scriptLoaded = false;
      console.error("Failed to load Vercel Web Analytics.");
    });
    scriptLoaded = true;
    document.head.append(script);
  }

  settings.addEventListener("click", () => {
    openedFromSettings = true;
    prompt.hidden = false;
    settings.setAttribute("aria-expanded", "true");
    prompt
      .querySelector<HTMLButtonElement>(
        '[data-consent="' + (choice || "no") + '"]',
      )
      ?.focus();
  });

  for (const button of prompt.querySelectorAll<HTMLButtonElement>(
    "[data-consent]",
  )) {
    button.addEventListener("click", () => {
      const value = button.dataset.consent;
      if (value !== "yes" && value !== "no") return;
      try {
        storage?.setItem(key, value);
      } catch (error) {
        console.warn("Could not save analytics consent.", error);
      }
      apply(value);
      if (openedFromSettings) settings.focus();
      openedFromSettings = false;
    });
  }

  window.addEventListener("storage", (event) => {
    if (
      storage &&
      event.storageArea === storage &&
      (event.key === key || event.key === null)
    ) {
      apply(event.newValue);
    }
  });

  let saved: string | null = null;
  try {
    saved = storage?.getItem(key) ?? null;
  } catch (error) {
    console.warn("Could not read analytics consent.", error);
  }
  apply(saved);
}
