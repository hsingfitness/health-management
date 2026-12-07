(function () {
  "use strict";
  const API = "https://health-management-llck.onrender.com/api";
  const mount = document.getElementById("education-content");
  if (!mount) return;
  const slug = mount.dataset.educationSlug;
  const inFitness = /\/fitness\//.test(location.pathname);
  const root = inFitness ? "../" : "";
  const current = inFitness ? "fitness/" + location.pathname.split("/").pop() : "education.html";

  function goLogin() {
    location.replace(root + "login.html?redirect=" + encodeURIComponent(current));
  }
  function locked(message) {
    mount.innerHTML = '<section class="section-heading"><div class="container"><p class="eyebrow">MEMBERS ONLY</p><h1>Education Library</h1>' +
      '<p id="education-lock-message"></p><p>One active membership unlocks all five Education areas and the complete Fitness pathway.</p>' +
      '<a class="button button-primary" href="' + root + 'education-membership.html">View Education Membership</a> ' +
      '<a class="button" href="' + root + 'index.html">Return Home</a></div></section>';
    const messageElement = mount.querySelector("#education-lock-message");
    if (messageElement) messageElement.textContent = message;
  }

  function parseCompletedSections(rawValue) {
    try {
      const stored = JSON.parse(rawValue || "[]");
      return new Set(Array.isArray(stored) ? stored.filter(function (id) {
        return typeof id === "string" && id.length > 0 && id.length <= 120;
      }) : []);
    } catch (error) {
      return new Set();
    }
  }

  function readCompletedSections() {
    try {
      return parseCompletedSections(localStorage.getItem("hm_education_progress_v1_" + slug));
    } catch (error) {
      return new Set();
    }
  }

  function saveCompletedSections(completed) {
    try {
      localStorage.setItem("hm_education_progress_v1_" + slug, JSON.stringify(Array.from(completed)));
      return true;
    } catch (error) {
      return false;
    }
  }

  function translateEducationIndex(index) {
    let language = "en";
    try {
      language = localStorage.getItem("hm_lang") || "en";
    } catch (error) {
      language = "en";
    }
    const dictionary = window.I18N && window.I18N[language];
    if (!dictionary) return;
    index.querySelectorAll("[data-i18n]").forEach(function (element) {
      const value = dictionary[element.dataset.i18n];
      if (typeof value === "string") element.textContent = value;
    });
    index.querySelectorAll("[data-i18n-placeholder]").forEach(function (element) {
      const value = dictionary[element.dataset.i18nPlaceholder];
      if (typeof value === "string") element.setAttribute("placeholder", value);
    });
    index.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {
      const value = dictionary[element.dataset.i18nAriaLabel];
      if (typeof value === "string") element.setAttribute("aria-label", value);
    });
  }

  function buildEducationIndex() {
    const existingIndex = mount.querySelector(".education-index");
    if (existingIndex) existingIndex.remove();
    const headings = Array.from(mount.querySelectorAll("h2, h3")).filter(function (heading) {
      return heading.textContent.trim();
    });
    if (!headings.length) return;
    const usedIds = new Set(Array.from(document.querySelectorAll("[id]")).map(function (element) {
      return element.id;
    }));
    function uniqueId(base) {
      let candidate = base;
      let suffix = 2;
      while (usedIds.has(candidate)) {
        candidate = base + "-" + suffix;
        suffix += 1;
      }
      usedIds.add(candidate);
      return candidate;
    }

    const index = document.createElement("section");
    index.className = "education-index";
    index.setAttribute("aria-labelledby", uniqueId("education-index-title"));

    const container = document.createElement("div");
    container.className = "container";

    const title = document.createElement("h2");
    title.id = index.getAttribute("aria-labelledby");
    title.dataset.i18n = "education.index.title";
    title.textContent = "Explore the Education library";

    const label = document.createElement("label");
    label.htmlFor = uniqueId("education-index-search");
    label.dataset.i18n = "education.index.searchLabel";
    label.textContent = "Search section titles";

    const search = document.createElement("input");
    search.type = "search";
    search.id = label.htmlFor;
    search.placeholder = "Enter a topic";
    search.dataset.i18nPlaceholder = "education.index.searchPlaceholder";
    search.setAttribute("aria-controls", uniqueId("education-index-links"));

    const nav = document.createElement("nav");
    nav.id = search.getAttribute("aria-controls");
    nav.setAttribute("aria-label", "Education section index");
    nav.dataset.i18nAriaLabel = "education.index.navLabel";

    const list = document.createElement("ul");
    const entries = [];
    const completedSections = readCompletedSections();
    const legacyTitleOccurrences = new Map();
    const stableIdentityOccurrences = new Map();
    const headingStack = [];
    let migratedLegacyProgress = false;

    function fingerprint(value) {
      let firstHash = 2166136261;
      let secondHash = 2246822519;
      for (let i = 0; i < value.length; i += 1) {
        const code = value.charCodeAt(i);
        firstHash = Math.imul(firstHash ^ code, 16777619);
        secondHash = Math.imul(secondHash ^ code, 3266489917);
      }
      return (firstHash >>> 0).toString(36) + "-" + (secondHash >>> 0).toString(36);
    }

    headings.forEach(function (heading, position) {
      const labelText = heading.textContent.replace(/\\s+/g, " ").trim();
      if (!labelText) return;
      if (!heading.id) {
        let candidate = "education-section-" + (position + 1);
        let suffix = 1;
        while (usedIds.has(candidate)) {
          suffix += 1;
          candidate = "education-section-" + (position + 1) + "-" + suffix;
        }
        heading.id = candidate;
        usedIds.add(candidate);
      }

      const generatedAnchor = /^education-section-\\d+(?:-\\d+)?$/.test(heading.id);
      const headingLevel = Number(heading.tagName.slice(1));
      while (headingStack.length && headingStack[headingStack.length - 1].level >= headingLevel) {
        headingStack.pop();
      }
      const parentSignature = headingStack.length
        ? headingStack[headingStack.length - 1].signature
        : "root";
      const translationKey = heading.dataset.i18n;
      const titleVariants = [];
      ["en", "zh", "ja", "ko"].forEach(function (language) {
        const dictionary = window.I18N && window.I18N[language];
        const translatedTitle = translationKey && dictionary && typeof dictionary[translationKey] === "string"
          ? dictionary[translationKey]
          : (heading.dataset.i18nOriginal || labelText);
        const normalizedTitle = translatedTitle.normalize("NFKC").trim().toLocaleLowerCase();
        if (normalizedTitle && titleVariants.indexOf(normalizedTitle) === -1) titleVariants.push(normalizedTitle);
      });
      titleVariants.sort();

      const titleIdentity = translationKey ? "i18n:" + translationKey : "title:" + titleVariants.join("|");
      const occurrenceKey = parentSignature + ">" + titleIdentity;
      const identityOccurrence = (stableIdentityOccurrences.get(occurrenceKey) || 0) + 1;
      stableIdentityOccurrences.set(occurrenceKey, identityOccurrence);
      const stableSignature = occurrenceKey + "#" + identityOccurrence;

      let progressKey = heading.dataset.educationProgressKey;
      if (!progressKey) {
        progressKey = generatedAnchor
          ? "content:" + fingerprint(stableSignature)
          : "id:" + heading.id;

        if (generatedAnchor) {
          const legacyKeys = [];
          ["en", "zh", "ja", "ko"].forEach(function (language) {
            const dictionary = window.I18N && window.I18N[language];
            const translatedTitle = translationKey && dictionary && typeof dictionary[translationKey] === "string"
              ? dictionary[translationKey]
              : (heading.dataset.i18nOriginal || labelText);
            const normalizedTitle = translatedTitle.normalize("NFKC").trim().toLocaleLowerCase();
            const legacyOccurrenceKey = language + ":" + normalizedTitle;
            const legacyOccurrence = (legacyTitleOccurrences.get(legacyOccurrenceKey) || 0) + 1;
            legacyTitleOccurrences.set(legacyOccurrenceKey, legacyOccurrence);
            let legacyKey = "title:" + fingerprint(normalizedTitle);
            if (legacyOccurrence > 1) legacyKey += ":" + legacyOccurrence;
            legacyKeys.push(legacyKey);
          });
          legacyKeys.forEach(function (legacyKey) {
            if (completedSections.has(legacyKey)) {
              completedSections.delete(legacyKey);
              completedSections.add(progressKey);
              migratedLegacyProgress = true;
            }
          });
        }
        heading.dataset.educationProgressKey = progressKey;
      }

      headingStack.push({ level: headingLevel, signature: stableSignature });
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + heading.id;
      link.textContent = labelText;
      item.appendChild(link);

      const readLabel = document.createElement("label");
      readLabel.htmlFor = uniqueId("education-read-" + (position + 1));
      readLabel.className = "education-read-control";
      const readCheckbox = document.createElement("input");
      readCheckbox.type = "checkbox";
      readCheckbox.id = readLabel.htmlFor;
      readCheckbox.checked = completedSections.has(progressKey);
      readCheckbox.addEventListener("change", function () {
        if (readCheckbox.checked) completedSections.add(progressKey);
        else completedSections.delete(progressKey);
        const persisted = saveCompletedSections(completedSections);
        storageNotice.hidden = persisted;
        storageNotice.textContent = persisted ? "" : storageUnavailableText();
        updateProgress();
      });
      const readLabelText = document.createElement("span");
      readLabelText.dataset.i18n = "education.progress.markRead";
      readLabelText.textContent = "Read";
      readLabel.appendChild(readCheckbox);
      readLabel.appendChild(readLabelText);
      item.appendChild(readLabel);
      list.appendChild(item);
      entries.push({ item: item, searchText: labelText.toLocaleLowerCase(), checkbox: readCheckbox, progressKey: progressKey });
    });

    if (!entries.length) return;
    if (migratedLegacyProgress) saveCompletedSections(completedSections);
    nav.appendChild(list);

    // Persist only section IDs in this browser; no account, health, or server data is involved.
    const progressSummary = document.createElement("p");
    progressSummary.className = "education-progress-summary";
    progressSummary.setAttribute("role", "status");
    progressSummary.setAttribute("aria-live", "polite");

    const storageNotice = document.createElement("span");
    storageNotice.className = "education-progress-storage-notice";
    storageNotice.hidden = true;

    function storageUnavailableText() {
      let language = "en";
      try {
        language = localStorage.getItem("hm_lang") || "en";
      } catch (error) {
        language = "en";
      }
      const messages = {
        en: "Browser storage is unavailable. Reading progress may not remain after you leave or refresh this page.",
        zh: "浏览器存储不可用。离开或刷新页面后，阅读进度可能无法保留。",
        ja: "ブラウザーのストレージを利用できません。ページを離れるか再読み込みすると、読書の進捗が保持されない場合があります。",
        ko: "브라우저 저장소를 사용할 수 없습니다. 페이지를 떠나거나 새로고침하면 읽기 진행 상황이 유지되지 않을 수 있습니다."
      };
      return messages[language] || messages.en;
    }

    const progressLabel = document.createElement("span");
    progressLabel.dataset.i18n = "education.progress.summary";
    progressLabel.textContent = "Sections read";

    const progressCount = document.createElement("strong");
    const progress = document.createElement("progress");
    progress.max = entries.length;
    progress.setAttribute("aria-label", "Education reading progress");
    progress.dataset.i18nAriaLabel = "education.progress.progressLabel";

    function updateProgress() {
      const completed = entries.filter(function (entry) {
        return entry.checkbox.checked;
      }).length;
      progress.value = completed;
      progressCount.textContent = completed + " / " + entries.length;
    }
    updateProgress();
    progressSummary.appendChild(progressLabel);
    progressSummary.appendChild(progressCount);
    progressSummary.appendChild(storageNotice);

    window.addEventListener("storage", function (event) {
      const storageKey = "hm_education_progress_v1_" + slug;
      if (event.key !== storageKey && event.key !== null) return;
      completedSections.clear();
      parseCompletedSections(event.key === null ? "[]" : event.newValue).forEach(function (id) {
        completedSections.add(id);
      });
      entries.forEach(function (entry) {
        entry.checkbox.checked = completedSections.has(entry.progressKey);
      });
      updateProgress();
    });

    const empty = document.createElement("p");
    empty.hidden = true;
    empty.setAttribute("role", "status");
    empty.dataset.i18n = "education.index.noResults";
    empty.textContent = "No sections match your search.";

    container.appendChild(title);
    container.appendChild(progressSummary);
    container.appendChild(progress);
    container.appendChild(label);
    container.appendChild(search);
    container.appendChild(nav);
    container.appendChild(empty);
    index.appendChild(container);
    translateEducationIndex(index);

    const pageTitle = mount.querySelector("h1");
    const hero = pageTitle && pageTitle.closest("section");
    if (hero) hero.insertAdjacentElement("afterend", index);
    else if (pageTitle) pageTitle.insertAdjacentElement("afterend", index);
    else mount.insertBefore(index, mount.firstChild);

    search.addEventListener("input", function () {
      const query = search.value.trim().toLocaleLowerCase();
      let visible = 0;
      entries.forEach(function (entry) {
        const matches = !query || entry.searchText.includes(query);
        entry.item.hidden = !matches;
        if (matches) visible += 1;
      });
      empty.hidden = visible > 0;
    });
  }

  async function load() {
    const token = localStorage.getItem("hm_token");
    if (!token) { goLogin(); return; }
    try {
      const headers = { Authorization: "Bearer " + token };
      const accessResponse = await fetch(API + "/education/access", { headers });
      if (accessResponse.status === 401) { if (typeof clearSession === "function") clearSession(); goLogin(); return; }
      if (!accessResponse.ok) throw new Error("Membership status could not be checked.");
      const access = await accessResponse.json();
      if (!access.active) { locked("An active Education membership is required to enter this library."); return; }
      const response = await fetch(API + "/education/content/" + encodeURIComponent(slug), { headers });
      if (response.status === 401) { if (typeof clearSession === "function") clearSession(); goLogin(); return; }
      if (response.status === 403) { locked("Your Education membership is not currently active."); return; }
      if (!response.ok) throw new Error("Course content could not be loaded.");
      const content = await response.json();
      if (window.I18N && content.translations) {
        Object.keys(content.translations).forEach(function (lang) {
          if (window.I18N[lang]) Object.assign(window.I18N[lang], content.translations[lang]);
        });
      }
      mount.innerHTML = content.html;
      // Let the language engine translate the newly inserted headings before indexing them.
      window.setTimeout(buildEducationIndex, 0);
    } catch (error) {
      locked(error.message || "Education is temporarily unavailable. Please try again.");
    }
  }
  document.addEventListener("hm:languagechange", function () {
    if (mount.querySelector(".education-index")) window.setTimeout(buildEducationIndex, 0);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
