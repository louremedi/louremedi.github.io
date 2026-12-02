const languageOptions = Array.from(document.querySelectorAll(".language-option"));
const languageSwitch = document.querySelector(".language-switch");
const pdfButton = document.querySelector("#pdf-button");
const translations = Array.from(document.querySelectorAll("[data-i18n]"));

let currentLanguage = document.documentElement.lang;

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

  languageOptions.forEach((option) => {
    option.setAttribute("aria-pressed", String(option.dataset.language === language));
  });

  document.documentElement.lang = language;
  currentLanguage = language;
  languageSwitch.hidden = false;
}

function showLanguageError(error) {
  console.error("Language switch failed.", error);
  languageSwitch.hidden = true;
}

pdfButton.addEventListener("click", () => window.print());

languageOptions.forEach((option) => {
  option.addEventListener("click", async () => {
    const language = option.dataset.language;
    if (language === currentLanguage) {
      return;
    }

    languageOptions.forEach((languageOption) => {
      languageOption.disabled = true;
    });

    try {
      await applyLanguage(language);
    } catch (error) {
      showLanguageError(error);
    } finally {
      languageOptions.forEach((languageOption) => {
        languageOption.disabled = false;
      });
    }
  });
});

languageOptions.forEach((option) => {
  option.disabled = true;
});
applyLanguage(currentLanguage).catch(showLanguageError).finally(() => {
  languageOptions.forEach((option) => {
    option.disabled = false;
  });
});
