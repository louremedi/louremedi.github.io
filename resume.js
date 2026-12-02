const languageSwitch = document.querySelector(".language-switch");
const pdfButton = document.querySelector("#pdf-button");
const shareButton = document.querySelector("#share-button");
const translations = Array.from(document.querySelectorAll("[data-i18n]"));

let currentLanguage = document.documentElement.lang;

if (typeof navigator.share === "function") {
  document.body.classList.add("supports-web-share");
  shareButton.addEventListener("click", async () => {
    try {
      await navigator.share({
        title: document.title,
        url: window.location.href
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      console.error("Resume sharing failed.", error);
    }
  });
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getTranslation(dictionary, key) {
  const value = key.split(".").reduce((current, part) => {
    if (!isRecord(current) || !Object.prototype.hasOwnProperty.call(current, part)) {
      throw new Error(`Missing translation: ${key}`);
    }

    return current[part];
  }, dictionary);

  if (typeof value !== "string") {
    throw new Error(`Translation is not a string: ${key}`);
  }

  return value;
}

async function applyLanguage(language) {
  const response = await fetch(`./locales/${language}.json?v=2`, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Could not load ${language} translations (${response.status}).`);
  }

  const dictionary = await response.json();
  if (!isRecord(dictionary)) {
    throw new Error(`Invalid translation file for ${language}.`);
  }

  const updates = translations.map((element) => ({
    element,
    value: getTranslation(dictionary, element.dataset.i18n),
    attribute: element.dataset.i18nAttribute
  }));

  updates.forEach(({ element, value, attribute }) => {
    if (attribute) {
      element.setAttribute(attribute, value);
    } else {
      element.textContent = value;
    }
  });

  languageSwitch.setAttribute("aria-checked", String(language === "fr"));
  languageSwitch.dataset.activeLanguage = language;
  document.documentElement.lang = language;
  currentLanguage = language;
  languageSwitch.hidden = false;
}

function showLanguageError(error) {
  console.error("Language switch failed.", error);
  languageSwitch.hidden = true;
}

pdfButton.addEventListener("click", () => window.print());

languageSwitch.addEventListener("click", async () => {
  const language = currentLanguage === "en" ? "fr" : "en";
  languageSwitch.disabled = true;

  try {
    await applyLanguage(language);
  } catch (error) {
    showLanguageError(error);
  } finally {
    languageSwitch.disabled = false;
  }
});

languageSwitch.disabled = true;
applyLanguage(currentLanguage).catch(showLanguageError).finally(() => {
  languageSwitch.disabled = false;
});
