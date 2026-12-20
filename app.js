(function () {
  "use strict";

  const cfg = window.SITE_CONFIG || {};

  function clean(val) {
    return typeof val === "string" ? val.trim() : "";
  }

  function sanitizeHttpUrl(val) {
    const raw = clean(val);
    if (!raw) return "";
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch (_) {
      return "";
    }
    return "";
  }

  function sanitizePhoneHref(val) {
    const raw = clean(val);
    if (!raw) return "";
    const normalized = raw.replace(/[\s()-]/g, "");
    return /^\+?[0-9]{5,20}$/.test(normalized) ? normalized : "";
  }

  function buildMessengerUrl(baseUrl, text) {
    const base = sanitizeHttpUrl(baseUrl);
    if (!base) return "";
    if (!text) return base;
    const sep = base.includes("?") ? "&" : "?";
    return base + sep + "text=" + encodeURIComponent(text);
  }

  function deriveTelegramLabel(url) {
    const custom = clean(cfg.telegramLabel);
    if (custom) return custom;
    const raw = sanitizeHttpUrl(url);
    if (!raw) return "";
    const match = raw.match(/(?:t\.me|telegram\.me)\/([^/?#]+)/i);
    return match ? "@" + match[1] : raw;
  }

  function deriveWhatsappLabel(url) {
    const custom = clean(cfg.whatsappLabel);
    if (custom) return custom;
    const raw = sanitizeHttpUrl(url);
    if (!raw) return "";
    const digitsMatch = raw.match(/wa\.me\/(\d{10,15})/i);
    if (digitsMatch) {
      const d = digitsMatch[1];
      if (d.length === 11 && d.startsWith("7")) {
        return "+7 (" + d.slice(1, 4) + ") " + d.slice(4, 7) + "-" + d.slice(7, 9) + "-" + d.slice(9, 11);
      }
      return "+" + d;
    }
    return raw;
  }

  let currentPrefillText = "";

  // 1. Apply public config values to DOM
  function applyConfig() {
    const company = clean(cfg.companyName);
    if (company) {
      if (document.body.dataset.page === "404") {
        document.title = "404 — Страница не найдена | " + company;
      } else {
        document.title = company + " — Ремонт стиральных машин на дому в Санкт-Петербурге";
      }
      document.querySelectorAll("[data-company-name]").forEach((el) => {
        el.textContent = company;
      });
    }

    const hours = clean(cfg.workHours);
    if (hours) {
      document.querySelectorAll("[data-work-hours]").forEach((el) => {
        el.textContent = hours;
      });
    }

    const phoneDisplay = clean(cfg.phoneDisplay);
    const phoneHref = sanitizePhoneHref(cfg.phoneHref);
    const hasPhone = Boolean(phoneDisplay && phoneHref);

    document.querySelectorAll("[data-phone-link]").forEach((el) => {
      if (hasPhone) {
        el.setAttribute("href", "tel:" + phoneHref);
        if (!el.classList.contains("dock-btn")) {
          el.textContent = phoneDisplay;
        }
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    document.querySelectorAll("[data-phone-cta]").forEach((el) => {
      if (hasPhone) {
        el.setAttribute("href", "tel:" + phoneHref);
        el.textContent = "Позвонить: " + phoneDisplay;
        el.hidden = false;
      } else if (el.closest(".hero")) {
        el.setAttribute("href", "#contacts");
        el.textContent = "Связаться с нами";
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    const tgUrl = sanitizeHttpUrl(cfg.telegramUrl);
    const waUrl = sanitizeHttpUrl(cfg.whatsappUrl);
    const hasAnyMessenger = Boolean(tgUrl || waUrl);

    document.querySelectorAll("[data-messenger-group]").forEach((el) => {
      el.hidden = !hasAnyMessenger;
    });

    const phoneCard = document.getElementById("channel-phone");
    const phoneText = document.querySelector("[data-phone-display]");
    if (phoneCard && phoneText) {
      if (hasPhone) {
        phoneCard.setAttribute("href", "tel:" + phoneHref);
        phoneCard.removeAttribute("aria-disabled");
        phoneCard.classList.remove("is-pending");
        phoneText.textContent = phoneDisplay;
      } else {
        phoneCard.removeAttribute("href");
        phoneCard.setAttribute("aria-disabled", "true");
        phoneCard.classList.add("is-pending");
        phoneText.textContent = "Скоро подключим";
      }
    }

    syncMessengerLinks();

    const dock = document.getElementById("mobile-dock");
    if (dock) {
      dock.hidden = !(hasPhone || hasAnyMessenger);
    }

    const legalParts = [];
    if (clean(cfg.legalName)) legalParts.push(clean(cfg.legalName));
    if (clean(cfg.inn)) legalParts.push("ИНН " + clean(cfg.inn));

    const footerLegal = document.getElementById("footer-legal");
    if (footerLegal) {
      if (legalParts.length > 0) {
        footerLegal.textContent = legalParts.join(", ");
        footerLegal.hidden = false;
      } else {
        footerLegal.hidden = true;
      }
    }
  }

  function syncMessengerLinks() {
    const tgUrl = sanitizeHttpUrl(cfg.telegramUrl);
    const waUrl = sanitizeHttpUrl(cfg.whatsappUrl);
    const tgFinal = buildMessengerUrl(tgUrl, currentPrefillText);
    const waFinal = buildMessengerUrl(waUrl, currentPrefillText);

    document.querySelectorAll("[data-telegram-link]").forEach((el) => {
      if (tgFinal) {
        el.setAttribute("href", tgFinal);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    document.querySelectorAll("[data-whatsapp-link]").forEach((el) => {
      if (waFinal) {
        el.setAttribute("href", waFinal);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    const tgCard = document.getElementById("channel-telegram");
    const tgText = document.querySelector("[data-telegram-label]");
    if (tgCard && tgText) {
      if (tgFinal) {
        tgCard.setAttribute("href", tgFinal);
        tgCard.setAttribute("target", "_blank");
        tgCard.setAttribute("rel", "noopener noreferrer");
        tgCard.removeAttribute("aria-disabled");
        tgCard.classList.remove("is-pending");
        tgText.textContent = deriveTelegramLabel(tgUrl);
      } else {
        tgCard.removeAttribute("href");
        tgCard.removeAttribute("target");
        tgCard.removeAttribute("rel");
        tgCard.setAttribute("aria-disabled", "true");
        tgCard.classList.add("is-pending");
        tgText.textContent = "Скоро подключим";
      }
    }

    const waCard = document.getElementById("channel-whatsapp");
    const waText = document.querySelector("[data-whatsapp-label]");
    if (waCard && waText) {
      if (waFinal) {
        waCard.setAttribute("href", waFinal);
        waCard.setAttribute("target", "_blank");
        waCard.setAttribute("rel", "noopener noreferrer");
        waCard.removeAttribute("aria-disabled");
        waCard.classList.remove("is-pending");
        waText.textContent = deriveWhatsappLabel(waUrl);
      } else {
        waCard.removeAttribute("href");
        waCard.removeAttribute("target");
        waCard.removeAttribute("rel");
        waCard.setAttribute("aria-disabled", "true");
        waCard.classList.add("is-pending");
        waText.textContent = "Скоро подключим";
      }
    }
  }

  // 2. Symptom / error-code jump to #contacts (appends ?text=... to all TG & WA links)
  const topicNoteEl = document.getElementById("prefill-topic-note");

  function clearPrefillTopic() {
    currentPrefillText = "";
    syncMessengerLinks();
    if (topicNoteEl) {
      topicNoteEl.replaceChildren();
      topicNoteEl.hidden = true;
    }
  }

  function prefillMessage(issueText, brandName) {
    const brandPart = brandName ? " (" + brandName + ")" : "";
    currentPrefillText =
      "Здравствуйте! Нужен ремонт стиральной машины" +
      brandPart +
      " в СПб. Проблема: " +
      issueText +
      ". Мой район / метро: ";
    syncMessengerLinks();

    if (topicNoteEl) {
      topicNoteEl.replaceChildren();
      const label = document.createElement("span");
      label.textContent =
        "Выбранная тема для сообщения: " +
        issueText +
        (brandName ? " (" + brandName + ")" : "");
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "btn-topic-clear";
      clearBtn.textContent = "Сбросить";
      clearBtn.addEventListener("click", clearPrefillTopic);

      topicNoteEl.appendChild(label);
      topicNoteEl.appendChild(clearBtn);
      topicNoteEl.hidden = false;
    }

    const section = document.getElementById("contacts");
    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
    }
  }

  document.querySelectorAll("[data-prefill-issue]").forEach((btn) => {
    btn.addEventListener("click", () => {
      prefillMessage(btn.getAttribute("data-prefill-issue") || "");
    });
  });

  // 3. Mobile navigation (with body scroll-lock, Escape close, resize reset)
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");
  if (navToggle && mainNav) {
    function setNavOpen(open) {
      mainNav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    }

    navToggle.addEventListener("click", () => {
      const next = !mainNav.classList.contains("is-open");
      setNavOpen(next);
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setNavOpen(false);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mainNav.classList.contains("is-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 920 && mainNav.classList.contains("is-open")) {
        setNavOpen(false);
      }
    });
  }

  // 4. Error codes lookup
  const ERROR_CODES = {
    bosch: [
      {
        code: "E18 / F18",
        title: "Вода не сливается за отведенное время",
        cause: "Засор сливного фильтра или патрубка, перегиб шланга, износ помпы.",
        selfCheck: "Проверьте и прочистите сливной фильтр внизу справа (подставьте таз) и убедитесь, что сливной шланг не пережат.",
        brandLabel: "Bosch / Siemens"
      },
      {
        code: "E17 / F17",
        title: "Превышено время набора воды",
        cause: "Слабый напор, засорена сетка заливного клапана или неисправен сам клапан.",
        selfCheck: "Убедитесь, что кран подачи воды полностью открыт и шланг не перегнут.",
        brandLabel: "Bosch / Siemens"
      },
      {
        code: "E23 / F23",
        title: "Сработала защита от протечек AquaStop",
        cause: "В поддоне машины скопилась вода из-за течи патрубка, манжеты или бака.",
        selfCheck: "Перекройте подачу воды и отключите машину от сети. Самостоятельно запускать стирку не стоит.",
        brandLabel: "Bosch / Siemens"
      },
      {
        code: "E21 / F21",
        title: "Нет вращения барабана",
        cause: "Износ угольных щеток двигателя, неисправность таходатчика или модуля управления.",
        selfCheck: "Проверьте, не перегружен ли барабан тяжелым бельем.",
        brandLabel: "Bosch / Siemens"
      }
    ],
    lg: [
      {
        code: "OE",
        title: "Ошибка слива воды",
        cause: "Засор фильтра, патрубка или неисправность сливного насоса.",
        selfCheck: "Откройте лючок внизу спереди, слейте воду через тонкий шланг и выкрутите фильтр для очистки.",
        brandLabel: "LG"
      },
      {
        code: "IE",
        title: "Вода не поступает в бак",
        cause: "Закрыт кран, забита входная сеточка, вышел из строя заливной клапан.",
        selfCheck: "Проверьте напор воды в квартире и положение вентиля на трубе.",
        brandLabel: "LG"
      },
      {
        code: "DE",
        title: "Люк не заблокирован",
        cause: "Дверца не закрыта до щелчка, сломан замок УБЛ или провисла петля.",
        selfCheck: "Проверьте, не попало ли белье в зазор дверцы, и плотно закройте люк.",
        brandLabel: "LG"
      },
      {
        code: "UE",
        title: "Дисбаланс барабана на отжиме",
        cause: "Белье сбилось в ком, машина стоит не по уровню или изношены амортизаторы.",
        selfCheck: "Расправьте белье внутри барабана вручную и перезапустите отжим.",
        brandLabel: "LG"
      }
    ],
    samsung: [
      {
        code: "5E / SE",
        title: "Нет слива воды",
        cause: "Засор сливного тракта, блокировка крыльчатки или сгорела помпа.",
        selfCheck: "Прочистите сливной фильтр и проверьте место подключения шланга к сифону.",
        brandLabel: "Samsung"
      },
      {
        code: "4E / 4C",
        title: "Ошибка залива воды",
        cause: "Нет давления в водопроводе, забита сеточка клапана или неисправен заливной клапан.",
        selfCheck: "Проверьте, открыт ли кран подачи воды и не пережат ли шланг.",
        brandLabel: "Samsung"
      },
      {
        code: "HE / H1",
        title: "Неисправность нагрева воды",
        cause: "Перегорел ТЭН или вышел из строя датчик температуры.",
        selfCheck: "Отключите машину от сети на 10 минут. Если ошибка возвращается, требуется замена ТЭНа или датчика.",
        brandLabel: "Samsung"
      },
      {
        code: "dE / dC",
        title: "Открыта или не заблокирована дверца",
        cause: "Неисправность блокиратора люка (УБЛ) или деформация крючка замка.",
        selfCheck: "Откройте и плотно закройте дверцу до характерного щелчка.",
        brandLabel: "Samsung"
      }
    ],
    electrolux: [
      {
        code: "E20",
        title: "Проблема со сливом воды",
        cause: "Засор фильтра или шланга, неисправность сливного насоса.",
        selfCheck: "Очистите фильтр слива в нижней части корпуса и проверьте высоту сливного шланга.",
        brandLabel: "Electrolux / Zanussi"
      },
      {
        code: "E10",
        title: "Не набирается вода",
        cause: "Слабый напор, засорена сетка залива или сломан клапан подачи воды.",
        selfCheck: "Проверьте кран подачи воды и убедитесь, что шланг не пережат мебелью.",
        brandLabel: "Electrolux / Zanussi"
      },
      {
        code: "E40",
        title: "Не закрыт или не заблокирован люк",
        cause: "Неисправность УБЛ, проводки замка или симистора на плате.",
        selfCheck: "Прижмите дверцу плотнее и попробуйте запустить программу снова.",
        brandLabel: "Electrolux / Zanussi"
      },
      {
        code: "EH0",
        title: "Проблемы с электропитанием",
        cause: "Нестабильное напряжение в сети, неисправная розетка или сетевой фильтр машины.",
        selfCheck: "Проверьте розетку другим прибором и не подключайте машину через слабый удлинитель.",
        brandLabel: "Electrolux / Zanussi"
      }
    ],
    indesit: [
      {
        code: "F05",
        title: "Не работает слив воды",
        cause: "Неисправен сливной насос, засор патрубка или сбой прессостата.",
        selfCheck: "Прочистите нижний фильтр и проверьте, не засорен ли сифон раковины.",
        brandLabel: "Indesit / Ariston"
      },
      {
        code: "F01",
        title: "Неисправность цепи двигателя",
        cause: "Попадание влаги на контакты мотора, износ щеток или пробой симистора платы.",
        selfCheck: "Отключите машину от сети. При повторении ошибки нужна диагностика мотора и платы.",
        brandLabel: "Indesit / Ariston"
      },
      {
        code: "F08",
        title: "Ошибка цепи нагревателя (ТЭН)",
        cause: "Пробой ТЭНа на корпус, неисправность датчика или залипание реле.",
        selfCheck: "В помещениях с высокой влажностью ошибка иногда появляется из-за сырости, но чаще требует замены ТЭНа.",
        brandLabel: "Indesit / Ariston"
      },
      {
        code: "F12",
        title: "Нет связи между платой индикации и силовым модулем",
        cause: "Окисление контактов шлейфа или сбой электронного модуля.",
        selfCheck: "Перезагрузите машину, отключив вилку из розетки на 15 минут.",
        brandLabel: "Indesit / Ariston"
      }
    ],
    beko: [
      {
        code: "H5 / E05",
        title: "Ошибка слива воды",
        cause: "Засор сливного фильтра, перегиб шланга или неисправность помпы.",
        selfCheck: "Прочистите нижний сливной фильтр и проверьте, свободно ли проходит вода в канализацию.",
        brandLabel: "Beko"
      },
      {
        code: "H7 / E07",
        title: "Не набирается вода или сбой датчика уровня",
        cause: "Закрыт кран, забита сеточка клапана, неисправен заливной клапан или прессостат.",
        selfCheck: "Убедитесь, что кран подачи воды открыт и напор в трубе достаточный.",
        brandLabel: "Beko"
      },
      {
        code: "H2 / E02",
        title: "Нет нагрева воды",
        cause: "Перегорел ТЭН, неисправен датчик температуры NTC или реле на плате.",
        selfCheck: "Перезапустите программу. Если стекло люка остается холодным на 60°C, потребуется замена ТЭНа.",
        brandLabel: "Beko"
      },
      {
        code: "H6 / E06",
        title: "Неисправность двигателя или симистора",
        cause: "Износ угольных щеток мотора, обрыв проводки или пробой симистора модуля.",
        selfCheck: "Отключите машину от сети на 10 минут. При повторении нужна диагностика двигателя.",
        brandLabel: "Beko"
      }
    ],
    haier: [
      {
        code: "ERR1 / E2",
        title: "Не закрыта или не заблокирована дверца люка",
        cause: "Неисправен замок УБЛ, перекос петли или сбой цепи блокировки.",
        selfCheck: "Проверьте, не зажало ли белье в проеме, и закройте дверцу до четкого щелчка.",
        brandLabel: "Haier"
      },
      {
        code: "ERR2 / E1",
        title: "Ошибка слива воды",
        cause: "Засорен фильтр слива, пережат шланг или заклинило сливной насос.",
        selfCheck: "Слейте воду и очистите фильтр в нижней части машины, проверьте сливной шланг.",
        brandLabel: "Haier"
      },
      {
        code: "ERR3 / F3",
        title: "Неисправность датчика температуры",
        cause: "Обрыв цепи датчика NTC или сбой нагревательного узла.",
        selfCheck: "Отключите машину от розетки на 15 минут. Если код остался, нужна проверка датчика и ТЭНа.",
        brandLabel: "Haier"
      },
      {
        code: "ERR4 / E4",
        title: "Превышено время набора воды или нет нагрева",
        cause: "Слабый напор, засор входной сетки или неисправность заливного клапана / ТЭНа.",
        selfCheck: "Проверьте кран подачи воды и шланг. При нормальном напоре потребуется диагностика клапана.",
        brandLabel: "Haier"
      }
    ]
  };

  const ALL_ERROR_CODES = Object.keys(ERROR_CODES).flatMap((key) => ERROR_CODES[key]);

  const diagBrandEl = document.getElementById("diag-brand");
  const diagSearchEl = document.getElementById("diag-search");
  const diagChipsEl = document.getElementById("diag-chips");
  const diagResultEl = document.getElementById("diag-result");

  let selectedCodeIndex = 0;
  let userSelectedBrand = false;

  function matchesQuery(item, q) {
    return (
      item.code.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.cause.toLowerCase().includes(q) ||
      item.brandLabel.toLowerCase().includes(q)
    );
  }

  function getFilteredCodes() {
    const brand = diagBrandEl ? diagBrandEl.value : "bosch";
    const list = ERROR_CODES[brand] || [];
    const q = (diagSearchEl ? diagSearchEl.value : "").trim().toLowerCase();
    if (!q) return { items: list, crossBrand: false };

    const inBrand = list.filter((item) => matchesQuery(item, q));
    if (inBrand.length > 0) {
      return { items: inBrand, crossBrand: false };
    }

    const acrossAll = ALL_ERROR_CODES.filter((item) => matchesQuery(item, q));
    return { items: acrossAll, crossBrand: acrossAll.length > 0 };
  }

  function getSelectedBrandLabel() {
    if (!diagBrandEl) return "";
    const opt = diagBrandEl.options[diagBrandEl.selectedIndex];
    return opt ? opt.textContent.trim() : "";
  }

  function renderDiagnostics() {
    if (!diagChipsEl || !diagResultEl) return;
    const { items, crossBrand } = getFilteredCodes();
    diagChipsEl.replaceChildren();
    diagResultEl.replaceChildren();

    if (items.length === 0) {
      const info = document.createElement("div");
      info.className = "diag-result-info";

      const title = document.createElement("h3");
      title.textContent = "Код не найден в быстром справочнике";

      const desc = document.createElement("p");
      desc.textContent =
        "Напишите нам марку и код с дисплея — подскажем вероятную причину и подберем мастера с нужной деталью.";

      info.appendChild(title);
      info.appendChild(desc);

      const actionWrap = document.createElement("div");
      const fb = document.createElement("button");
      fb.type = "button";
      fb.className = "btn btn-primary btn-sm";
      fb.textContent = "Написать мастеру";
      fb.addEventListener("click", () => {
        const q = diagSearchEl ? diagSearchEl.value.trim() : "";
        prefillMessage(
          q ? "Ошибка на дисплее: " + q : "Ошибка на дисплее",
          userSelectedBrand ? getSelectedBrandLabel() : ""
        );
      });
      actionWrap.appendChild(fb);

      diagResultEl.appendChild(info);
      diagResultEl.appendChild(actionWrap);
      return;
    }

    if (selectedCodeIndex >= items.length) selectedCodeIndex = 0;

    items.forEach((item, idx) => {
      const isActive = idx === selectedCodeIndex;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (isActive ? " is-active" : "");
      btn.setAttribute("aria-pressed", String(isActive));
      btn.textContent = crossBrand ? item.brandLabel + " · " + item.code : item.code;
      btn.addEventListener("click", () => {
        selectedCodeIndex = idx;
        renderDiagnostics();
      });
      diagChipsEl.appendChild(btn);
    });

    const current = items[selectedCodeIndex];

    const info = document.createElement("div");
    info.className = "diag-result-info";

    const badge = document.createElement("span");
    badge.className = "diag-code-badge";
    badge.textContent = current.brandLabel + " — " + current.code;

    const heading = document.createElement("h3");
    heading.textContent = current.title;

    const causeP = document.createElement("p");
    const causeLabel = document.createElement("strong");
    causeLabel.textContent = "Вероятная причина: ";
    causeP.appendChild(causeLabel);
    causeP.appendChild(document.createTextNode(current.cause));

    const selfCheck = document.createElement("div");
    selfCheck.className = "diag-selfcheck";
    const checkLabel = document.createElement("strong");
    checkLabel.textContent = "Что можно проверить самому: ";
    selfCheck.appendChild(checkLabel);
    selfCheck.appendChild(document.createTextNode(current.selfCheck));

    info.appendChild(badge);
    info.appendChild(heading);
    info.appendChild(causeP);
    info.appendChild(selfCheck);

    const actionWrap = document.createElement("div");
    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "btn btn-primary btn-sm";
    applyBtn.textContent = "Отправить код мастеру";
    applyBtn.addEventListener("click", () => {
      prefillMessage(
        "ошибка " + current.code + " (" + current.title.toLowerCase() + ")",
        current.brandLabel
      );
    });
    actionWrap.appendChild(applyBtn);

    diagResultEl.appendChild(info);
    diagResultEl.appendChild(actionWrap);
  }

  if (diagBrandEl) {
    diagBrandEl.addEventListener("change", () => {
      userSelectedBrand = true;
      selectedCodeIndex = 0;
      renderDiagnostics();
    });
  }
  if (diagSearchEl) {
    diagSearchEl.addEventListener("input", () => {
      selectedCodeIndex = 0;
      renderDiagnostics();
    });
  }

  // 5. Auto-hide sticky mobile dock when #contacts is visible or an input is focused
  const mobileDock = document.getElementById("mobile-dock");
  const contactsSection = document.getElementById("contacts");
  if (mobileDock) {
    let contactsVisible = false;
    let inputFocused = false;

    function syncDock() {
      mobileDock.classList.toggle("is-hidden", contactsVisible || inputFocused);
    }

    if (contactsSection && "IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          contactsVisible = entries.some((en) => en.isIntersecting);
          syncDock();
        },
        { threshold: 0.15 }
      );
      obs.observe(contactsSection);
    }

    document.addEventListener("focusin", (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        inputFocused = true;
        syncDock();
      }
    });

    document.addEventListener("focusout", () => {
      setTimeout(() => {
        const activeTag = document.activeElement && document.activeElement.tagName;
        inputFocused = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";
        syncDock();
      }, 120);
    });
  }

  // 6. Dynamic online/offline indicator based on Saint Petersburg (MSK, UTC+3) active hours 10:00-01:00
  function updateWorkStatus() {
    const statusEl = document.getElementById("work-status");
    if (!statusEl) return;
    let mskHour;
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Moscow",
        hour: "2-digit",
        hour12: false
      }).formatToParts(new Date());
      const hourPart = parts.find((p) => p.type === "hour");
      mskHour = hourPart ? parseInt(hourPart.value, 10) : new Date().getHours();
    } catch (_) {
      mskHour = (new Date().getUTCHours() + 3) % 24;
    }
    const isOnline = mskHour >= 10 || mskHour < 1;
    statusEl.textContent = isOnline ? "На связи" : "Ответим с 10:00";
    statusEl.classList.toggle("is-offline", !isOnline);
  }

  // 7. Cookie banner (shown only when localStorage flag is absent)
  const cookieBanner = document.getElementById("cookie-banner");
  const cookieAcceptBtn = document.getElementById("cookie-accept");
  if (cookieBanner && cookieAcceptBtn) {
    const COOKIE_KEY = "stirburo_cookie_ok";
    let accepted = false;
    try {
      accepted = window.localStorage.getItem(COOKIE_KEY) === "1";
    } catch (_) {
      accepted = false;
    }

    if (!accepted) {
      cookieBanner.classList.add("is-visible");
    }

    cookieAcceptBtn.addEventListener("click", () => {
      try {
        window.localStorage.setItem(COOKIE_KEY, "1");
      } catch (_) {
        // ignore storage errors in restricted browsing modes
      }
      cookieBanner.classList.remove("is-visible");
    });
  }

  applyConfig();
  renderDiagnostics();
  updateWorkStatus();
  setInterval(updateWorkStatus, 60000);
})();
