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
      } else if (company !== "СтирБюро" && document.title.includes("СтирБюро")) {
        document.title = document.title.replace("СтирБюро", company);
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

  const applianceType = (document.body && document.body.dataset.appliance) || "washer";
  const APPLIANCE_GENITIVE = {
    washer: "стиральной машины",
    dishwasher: "посудомоечной машины",
    fridge: "холодильника",
    stove: "электроплиты / духовки"
  };

  function prefillMessage(issueText, brandName) {
    const brandPart = brandName ? " (" + brandName + ")" : "";
    const applianceLabel = APPLIANCE_GENITIVE[applianceType] || "бытовой техники";
    currentPrefillText =
      "Здравствуйте! Нужен ремонт " +
      applianceLabel +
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

  const DIAGNOSTICS_BY_APPLIANCE = {
    washer: ERROR_CODES,
    dishwasher: {
      bosch: [
        {
          code: "E15",
          title: "Вода в поддоне, сработала защита AquaStop",
          cause: "Протечка патрубка, сальника циркуляционного насоса, уплотнителя или избыток пены от средства.",
          selfCheck: "Перекройте кран подачи воды и отключите машину от сети. Если ошибка появилась после моющего средства для рук, подождите высыхания поддона.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "E24 / E25",
          title: "Ошибка слива воды",
          cause: "Засор сетчатого фильтра, блокировка крыльчатки помпы или перегиб сливного шланга.",
          selfCheck: "Вытащите нижнюю корзину, снимите фильтр и проверьте крыльчатку насоса под крышкой на остатки пищи и осколки.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "E09",
          title: "Нет нагрева воды (проточный ТЭН)",
          cause: "Перегорел нагреватель в составе теплового насоса или неисправно реле нагрева на плате.",
          selfCheck: "Перезапустите цикл на 60°C. Если посуда остается холодной и мокрой, требуется ремонт или замена теплового насоса.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "E14 / E18",
          title: "Ошибка набора воды или датчика потока",
          cause: "Слабый напор, забита сетка клапана AquaStop или неисправен расходомер.",
          selfCheck: "Убедитесь, что вентиль подачи воды полностью открыт и шланг не пережат мебелью.",
          brandLabel: "Bosch / Siemens"
        }
      ],
      electrolux: [
        {
          code: "i10",
          title: "Вода не поступает в машину",
          cause: "Закрыт кран, засор входной сетки, перегиб шланга или неисправность заливного клапана.",
          selfCheck: "Проверьте напор воды в кране и убедитесь, что шланг подачи не перегнут за гарнитуром.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "i20",
          title: "Вода не сливается",
          cause: "Засор фильтра или сифона, поломка сливной помпы или датчика уровня воды.",
          selfCheck: "Промойте сетчатый фильтр на дне камеры и проверьте место подключения сливного шланга к сифону.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "i30",
          title: "Сработала защита от протечек",
          cause: "Скопление воды в нижнем поддоне из-за течи уплотнителей, патрубков или перелива.",
          selfCheck: "Перекройте подачу воды и отключите посудомойку от розетки до приезда мастера.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "i60",
          title: "Нет нагрева воды",
          cause: "Выход из строя проточного ТЭНа, датчика температуры, таходатчика или реле платы.",
          selfCheck: "Перезагрузите машину по питанию на 10 минут. Если нагрев не вернулся, нужна диагностика узла нагрева.",
          brandLabel: "Electrolux / Zanussi"
        }
      ],
      beko: [
        {
          code: "E01",
          title: "Перелив или вода в поддоне",
          cause: "Неисправность датчика уровня, клапана залива или протечка в нижней части корпуса.",
          selfCheck: "Перекройте кран воды и обесточьте машину. Самостоятельно наклонять встроенную ПММ не стоит.",
          brandLabel: "Beko"
        },
        {
          code: "E02",
          title: "Нет подачи воды",
          cause: "Закрыт вентиль, слабый напор, забита сетка на входе или неисправен заливной клапан.",
          selfCheck: "Откройте кран подачи полностью и проверьте, нет ли перегиба шланга.",
          brandLabel: "Beko"
        },
        {
          code: "H1 / H4",
          title: "Неисправность датчика температуры",
          cause: "Обрыв цепи NTC-датчика или сбой контактов проводки на плате управления.",
          selfCheck: "Отключите машину от сети на 15 минут. При повторении кода потребуется замена датчика.",
          brandLabel: "Beko"
        },
        {
          code: "H6",
          title: "Неисправность нагревательного элемента",
          cause: "Перегорел ТЭН, неисправно реле на модуле управления или обрыв жгута в двери.",
          selfCheck: "Попробуйте запустить другую программу. Если вода остается холодной, нужна проверка ТЭНа.",
          brandLabel: "Beko"
        }
      ],
      indesit: [
        {
          code: "F01 / AL01",
          title: "Сработала защита от протечек",
          cause: "Вода попала в поддон из-за течи патрубков, насоса или избыточного пенообразования.",
          selfCheck: "Перекройте кран подачи воды и выключите машину из розетки.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F03 / F05",
          title: "Ошибка слива воды или датчика",
          cause: "Засор сливного фильтра, перегиб шланга, неисправность сливного насоса или датчика.",
          selfCheck: "Очистите фильтр на дне моечной камеры и проверьте, не забит ли слив под раковиной.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F08 / F10",
          title: "Нет нагрева воды",
          cause: "Перегорел ТЭН, неисправно реле нагрева или окислились контакты платы.",
          selfCheck: "Перезагрузите технику отключением питания на 10 минут. При повторе нужна диагностика цепи нагрева.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F11",
          title: "Неисправность циркуляционного насоса",
          cause: "Заклинила крыльчатка, сгорела обмотка насоса или неисправна цепь питания.",
          selfCheck: "Убедитесь, что фильтр на дне плотно установлен и внутрь не попали крупные осколки или косточки.",
          brandLabel: "Indesit / Ariston"
        }
      ],
      hansa: [
        {
          code: "E1",
          title: "Превышено время набора воды",
          cause: "Слабый напор, закрытый кран, засор входной сетки или поломка заливного клапана.",
          selfCheck: "Проверьте вентиль подачи воды и состояние заливного шланга.",
          brandLabel: "Hansa"
        },
        {
          code: "E3",
          title: "Вода не нагревается до заданной температуры",
          cause: "Перегорел ТЭН, неисправен датчик NTC или реле нагрева на модуле.",
          selfCheck: "Попробуйте короткий горячий цикл. Если вода остается прохладной, потребуется замена нагревателя.",
          brandLabel: "Hansa"
        },
        {
          code: "E4",
          title: "Перелив или протечка в поддон",
          cause: "Неисправность впускного клапана, протечка корпуса или срабатывание поплавкового датчика.",
          selfCheck: "Перекройте подачу воды и отключите прибор от сети до осмотра мастером.",
          brandLabel: "Hansa"
        },
        {
          code: "E8",
          title: "Ошибка клапана распределения потоков",
          cause: "Сбой дивертора (клапана переключения между корзинами) или его проводки.",
          selfCheck: "Перезагрузите машину по питанию на 10 минут. Если код не ушел, нужна диагностика дивертора.",
          brandLabel: "Hansa"
        }
      ],
      midea: [
        {
          code: "E1",
          title: "Долгий набор воды",
          cause: "Слабое давление в трубе, закрыт кран, засор фильтра-сетки или поломка клапана.",
          selfCheck: "Убедитесь, что кран подачи полностью открыт и напор воды в квартире в норме.",
          brandLabel: "Midea / Weissgauff"
        },
        {
          code: "E3",
          title: "Неисправность нагрева воды",
          cause: "Перегорел ТЭН, вышел из строя термодатчик или реле управления нагревом.",
          selfCheck: "Выключите машину из розетки на 10 минут и повторите запуск программы.",
          brandLabel: "Midea / Weissgauff"
        },
        {
          code: "E4",
          title: "Протечка или вода в поддоне",
          cause: "Утечка через патрубки, сальник насоса, уплотнитель двери или избыток пены.",
          selfCheck: "Перекройте воду и обесточьте посудомойку.",
          brandLabel: "Midea / Weissgauff"
        },
        {
          code: "Ed",
          title: "Нет связи между платами управления",
          cause: "Поврежден или пережат шлейф в зоне петли дверцы, сбой электронного модуля.",
          selfCheck: "Отключите питание на 15 минут. Если ошибка возвращается, требуется проверка шлейфа и плат.",
          brandLabel: "Midea / Weissgauff"
        }
      ]
    },
    fridge: {
      samsung: [
        {
          code: "1E / 5E",
          title: "Ошибка датчика оттайки или температуры камеры",
          cause: "Обрыв цепи датчика, окисление разъема или выход из строя самого термосенсора.",
          selfCheck: "Перезагрузите холодильник на 10 минут. Если ошибка осталась, потребуется диагностика датчиков.",
          brandLabel: "Samsung"
        },
        {
          code: "22E / 23E",
          title: "Сбой вентилятора обдува No Frost",
          cause: "Крыльчатку заклинило наледью из-за сбоя оттайки или сгорел мотор вентилятора.",
          selfCheck: "Убедитесь, что дверца плотно закрывается и не осталась приоткрытой.",
          brandLabel: "Samsung"
        },
        {
          code: "dE / Rd",
          title: "Ошибка воздушной заслонки",
          cause: "Заклинил привод заслонки, обмерзание канала подачи холодного воздуха или сбой датчика.",
          selfCheck: "Не придвигайте продукты вплотную к задней стенке и вентиляционным отверстиям.",
          brandLabel: "Samsung"
        },
        {
          code: "PC Er / 88",
          title: "Нет связи между дисплеем и платой",
          cause: "Чаще всего перетерся шлейф в верхней петле дверцы или сбой модуля управления.",
          selfCheck: "Отключите холодильник из розетки на 15 минут и включите снова.",
          brandLabel: "Samsung"
        }
      ],
      lg: [
        {
          code: "Er FF",
          title: "Неисправность вентилятора морозильной камеры",
          cause: "Вентилятор обмерз из-за неисправности оттайки или вышел из строя сам мотор.",
          selfCheck: "Проверьте плотность закрытия дверцы морозилки. Если слышен скрежет или тишина, нужен осмотр.",
          brandLabel: "LG"
        },
        {
          code: "Er dH",
          title: "Ошибка системы оттайки No Frost",
          cause: "Перегорел ТЭН оттайки, сработал термопредохранитель или сбой датчика испарителя.",
          selfCheck: "После полной разморозки на 24 часа ошибка может временно уйти, но без ремонта вернется.",
          brandLabel: "LG"
        },
        {
          code: "Er FS / rS",
          title: "Ошибка датчика температуры камеры",
          cause: "Выход из строя датчика морозильной (FS) или холодильной (rS) камеры, либо обрыв проводки.",
          selfCheck: "Перезагрузите холодильник по питанию на 10 минут.",
          brandLabel: "LG"
        },
        {
          code: "Er CO",
          title: "Обрыв связи между модулем и панелью индикации",
          cause: "Повреждение шлейфа в петле двери или сбой электронной платы.",
          selfCheck: "Выдерните вилку из розетки на 10 минут и проверьте, исчезла ли индикация ошибки.",
          brandLabel: "LG"
        }
      ],
      bosch: [
        {
          code: "E1 / E2",
          title: "Неисправность датчика камеры или испарителя",
          cause: "Изменилось сопротивление сенсора или нарушен контакт в цепи датчика.",
          selfCheck: "Перезапустите холодильник через розетку на 15 минут.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "E3",
          title: "Ошибка датчика морозильной камеры",
          cause: "Обрыв или короткое замыкание датчика температуры в морозильном отделении.",
          selfCheck: "Убедитесь, что продукты не блокируют заднюю стенку морозилки.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "E15 / E20",
          title: "Сбой электронного модуля или связи",
          cause: "Проблема с питанием, скачок напряжения или неисправность силовой платы.",
          selfCheck: "Проверьте надежность контакта в розетке (не подключайте через слабый удлинитель).",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "AL / Alarm",
          title: "Температура в камере поднялась выше нормы",
          cause: "Неплотно закрыта дверь, частая загрузка теплых продуктов или реальный сбой охлаждения.",
          selfCheck: "Плотно закройте дверцы, уберите лишнее из проема и проверьте температуру через 2–3 часа.",
          brandLabel: "Bosch / Siemens"
        }
      ],
      haier: [
        {
          code: "F1 / F2",
          title: "Ошибка датчика температуры холодильной камеры",
          cause: "Неисправность сенсора или обрыв проводки в цепи индикации температуры.",
          selfCheck: "Отключите прибор от сети на 15 минут и включите снова.",
          brandLabel: "Haier"
        },
        {
          code: "F3",
          title: "Неисправность датчика или цепи оттайки",
          cause: "Сбой термодатчика испарителя, ТЭНа оттайки или термопредохранителя.",
          selfCheck: "Проверьте, не образовалась ли наледь на задней стенке и решетках обдува.",
          brandLabel: "Haier"
        },
        {
          code: "E1 / E2",
          title: "Сбой вентилятора охлаждения",
          cause: "Заклинивание крыльчатки льдом или выход из строя вентилятора испарителя.",
          selfCheck: "Убедитесь, что дверь закрыта герметично и в камере нет перегруза продуктами.",
          brandLabel: "Haier"
        },
        {
          code: "Ed",
          title: "Ошибка коммуникации между платой и дисплеем",
          cause: "Окисление контактов или перелом шлейфа в двери холодильника.",
          selfCheck: "Выключите холодильник из розетки на 10 минут для сброса контроллера.",
          brandLabel: "Haier"
        }
      ],
      liebherr: [
        {
          code: "F1 / F2",
          title: "Неисправность датчика воздуха или испарителя",
          cause: "Сбой термодатчика холодильной камеры (частая поломка из-за старения сенсора).",
          selfCheck: "Перезапустите прибор. Если температура скачет, требуется замена датчика.",
          brandLabel: "Liebherr"
        },
        {
          code: "F3 / F4",
          title: "Ошибка датчика морозильной камеры",
          cause: "Обрыв или неверные показания датчика воздуха/испарителя морозилки.",
          selfCheck: "Проверьте плотность закрытия ящиков и уплотнителя дверцы.",
          brandLabel: "Liebherr"
        },
        {
          code: "F0 / F7",
          title: "Сбой датчика BioFresh или окружающей среды",
          cause: "Неисправность сенсора зоны свежести либо наружного датчика температуры.",
          selfCheck: "Убедитесь, что холодильник не стоит вплотную к батарее или духовке.",
          brandLabel: "Liebherr"
        },
        {
          code: "Alarm",
          title: "Повышение температуры или открытая дверца",
          cause: "Приоткрытая дверь, перегрузка теплыми продуктами, утечка фреона или сбой компрессора.",
          selfCheck: "Проверьте уплотнитель дверцы по периметру и закройте дверь плотно.",
          brandLabel: "Liebherr"
        }
      ],
      atlant: [
        {
          code: "F1 / F2",
          title: "Неисправность датчика холодильной камеры",
          cause: "Выход из строя датчика температуры камеры или испарителя.",
          selfCheck: "Отключите холодильник на 10–15 минут от сети и снова включите.",
          brandLabel: "Атлант"
        },
        {
          code: "F4 / F5",
          title: "Скачок напряжения в сети",
          cause: "Напряжение в розетке вышло за допустимый диапазон (ниже 175 В или выше 255 В).",
          selfCheck: "Проверьте сеть другим прибором и по возможности используйте стабилизатор напряжения.",
          brandLabel: "Атлант"
        },
        {
          code: "F6 / F7",
          title: "Неисправность в цепи компрессора",
          cause: "Сбой пускозащитного реле, обмотки компрессора или силовой платы.",
          selfCheck: "Выключите прибор из розетки, чтобы не перегревать компрессор до приезда мастера.",
          brandLabel: "Атлант"
        },
        {
          code: "H / L",
          title: "Температура слишком высокая или низкая",
          cause: "Сбой терморегуляции, неплотное закрытие дверцы или утечка хладагента.",
          selfCheck: "Проверьте положение ручки/настройки температуры и прилегание уплотнителя.",
          brandLabel: "Атлант"
        }
      ],
      symptoms: [
        {
          code: "Верх теплый",
          title: "Морозилка морозит, верхняя камера теплая",
          cause: "Обмерзание системы No Frost, остановка вентилятора, заклинивание заслонки или утечка фреона.",
          selfCheck: "Не торопитесь полностью размораживать до осмотра: по характеру льда мастер быстрее найдет причину.",
          brandLabel: "По симптому"
        },
        {
          code: "Щелкает реле",
          title: "Щелкает, гудит и не запускается",
          cause: "Неисправность пускозащитного реле, низкое напряжение в сети или заклинивание компрессора.",
          selfCheck: "Отключите холодильник из розетки, чтобы не добить обмотку компрессора.",
          brandLabel: "По симптому"
        },
        {
          code: "Вода под ящиками",
          title: "Скапливается вода внутри или под холодильником",
          cause: "Засор дренажного отверстия на задней стенке камеры или трещина лотка над компрессором.",
          selfCheck: "Проверьте, не прижат ли пакет или овощи к задней стенке в зоне сливного канала.",
          brandLabel: "По симптому"
        },
        {
          code: "Ледяная шуба",
          title: "Намерзает толстый слой льда или снега",
          cause: "Неисправность уплотнителя двери, термостата, системы оттайки или утечка хладагента.",
          selfCheck: "Проверьте, плотно ли прилегает резинка дверцы по всему периметру (тест листом бумаги).",
          brandLabel: "По симптому"
        }
      ]
    },
    stove: {
      bosch: [
        {
          code: "E / Er22",
          title: "Ошибка сенсорной панели или залипание кнопки",
          cause: "Влага или жир на панели, сбой сенсорного модуля или перегрев электроники.",
          selfCheck: "Протрите панель насухо и отключите автомат на щитке на 10 минут для перезагрузки.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "F0 / F2 / F4",
          title: "Перегрев электроники или сбой силовой платы",
          cause: "Не работает вентилятор охлаждения, нет вентиляции под столешницей или неисправна плата.",
          selfCheck: "Дайте панели полностью остыть и проверьте, не перекрыт ли зазор охлаждения.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "F8",
          title: "Конфорка работала слишком долго",
          cause: "Сработало защитное автоотключение по времени или залипший сенсор.",
          selfCheck: "Выключите конфорку и дайте ей остыть. Если ошибка не сбрасывается, нужна проверка платы.",
          brandLabel: "Bosch / Siemens"
        },
        {
          code: "L / Ключ",
          title: "Включена блокировка от детей",
          cause: "Активна штатная защита от случайного нажатия сенсоров.",
          selfCheck: "Удерживайте символ ключа или блокировки 4–5 секунд, пока индикатор не погаснет. Мастер не нужен.",
          brandLabel: "Bosch / Siemens"
        }
      ],
      electrolux: [
        {
          code: "E6 / E641",
          title: "Ошибка силового модуля или инвертора индукции",
          cause: "Перегорел силовой блок (IGBT-транзисторы), проблемы с питанием или перегрев.",
          selfCheck: "Обесточьте панель через автомат на 10 минут. При повторе ошибки нужен ремонт силовой платы.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "E8",
          title: "Нет связи между сенсорным и силовым модулем",
          cause: "Нарушен контакт в шлейфе питания или сбой одной из электронных плат.",
          selfCheck: "Перезагрузите питание на щитке. Если код вернулся, требуется диагностика электроники.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "E9",
          title: "Ошибка конфигурации платы управления",
          cause: "Сбой прошивки или потеря связи с датчиками/силовым блоком после скачка напряжения.",
          selfCheck: "Отключите автомат на 15 минут. Если не помогло, необходима перепрошивка или ремонт платы.",
          brandLabel: "Electrolux / Zanussi"
        },
        {
          code: "L / F",
          title: "Блокировка панели или не видит посуду",
          cause: "L — включена блокировка; F — неподходящая посуда для индукции или сдвиг с зоны нагрева.",
          selfCheck: "Для F проверьте дно посуды магнитом и поставьте по центру. Для L удерживайте кнопку блокировки 4 сек.",
          brandLabel: "Electrolux / Zanussi"
        }
      ],
      gorenje: [
        {
          code: "F1 / F2",
          title: "Ошибка датчика температуры конфорки или духовки",
          cause: "Обрыв цепи NTC-датчика или короткое замыкание из-за перегрева.",
          selfCheck: "Дайте плите полностью остыть и перезапустите питание через автомат.",
          brandLabel: "Gorenje"
        },
        {
          code: "F6 / Er03",
          title: "Залита панель управления или сбой сенсора",
          cause: "На область кнопок попала жидкость, посуда или влага проникла внутрь корпуса.",
          selfCheck: "Уберите кастрюли с сенсора и протрите поверхность насухо.",
          brandLabel: "Gorenje"
        },
        {
          code: "F15 / F16",
          title: "Сбой силового модуля или перегрев",
          cause: "Перегрев зоны электроники, отказ вентилятора охлаждения или неисправность платы.",
          selfCheck: "Выключите плиту до полного остывания. При повторном коде нужна диагностика.",
          brandLabel: "Gorenje"
        },
        {
          code: "L",
          title: "Активна блокировка от детей",
          cause: "Случайно включилась защита от нажатий.",
          selfCheck: "Удерживайте кнопку с замком/ключом 3–5 секунд до звукового сигнала.",
          brandLabel: "Gorenje"
        }
      ],
      hansa: [
        {
          code: "E1 / E2",
          title: "Перегрев конфорки или сбой термодатчика",
          cause: "Отказ датчика температуры, перегрев стекла или неисправность вентилятора охлаждения.",
          selfCheck: "Выключите панель и дайте остыть 20 минут. Если код не уходит, нужен осмотр.",
          brandLabel: "Hansa"
        },
        {
          code: "E3 / E4",
          title: "Нестабильное напряжение сети",
          cause: "Напряжение ниже 170 В или выше 260 В, либо слабый контакт на клеммной колодке.",
          selfCheck: "Если мигает свет в квартире, дождитесь стабилизации сети. При запахе гари выключите автомат.",
          brandLabel: "Hansa"
        },
        {
          code: "E5 / E6",
          title: "Сбой датчика температуры платы или обрыв цепи",
          cause: "Выход из строя терморезистора на плате управления или окисление разъема.",
          selfCheck: "Обесточьте прибор на 10 минут через автомат на щитке.",
          brandLabel: "Hansa"
        },
        {
          code: "Lo",
          title: "Включена блокировка управления",
          cause: "Активирована защита от случайного включения.",
          selfCheck: "Нажмите и удерживайте индикатор ключа 3–5 секунд.",
          brandLabel: "Hansa"
        }
      ],
      haier: [
        {
          code: "E0 / U",
          title: "Индукционная панель не распознает посуду",
          cause: "Неподходящее дно посуды (алюминий, стекло), слишком маленький диаметр или сбой катушки.",
          selfCheck: "Проверьте дно магнитом: если не липнет, индукция ее не увидит. Поставьте кастрюлю по центру.",
          brandLabel: "Haier / Weissgauff"
        },
        {
          code: "E1 / E2",
          title: "Напряжение сети вне нормы или сбой питания",
          cause: "Пониженное/повышенное напряжение в квартире или плохой контакт в силовой розетке.",
          selfCheck: "Проверьте автомат на щитке и не включайте панель при сильных просадках сети.",
          brandLabel: "Haier / Weissgauff"
        },
        {
          code: "E3 / E4",
          title: "Перегрев зоны нагрева или сбой датчика NTC",
          cause: "Пустая сковорода перегрела стеклокерамику или вышел из строя термодатчик.",
          selfCheck: "Снимите посуду и дайте зоне нагрева остыть. Если ошибка не сбрасывается, нужна замена датчика.",
          brandLabel: "Haier / Weissgauff"
        },
        {
          code: "E6 / E9",
          title: "Неисправность силового блока или вентилятора",
          cause: "Заклинил кулер охлаждения либо неисправна силовая плата инвертора.",
          selfCheck: "Выключите панель через автомат. При повторении ошибки требуется диагностика.",
          brandLabel: "Haier / Weissgauff"
        }
      ],
      indesit: [
        {
          code: "F01 / F03",
          title: "Ошибка датчика температуры духовки или платы",
          cause: "Обрыв цепи термодатчика духовки или сбой электронного модуля.",
          selfCheck: "Отключите духовку от сети на 15 минут. Если ошибка возвращается, требуется проверка датчика.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F07",
          title: "Неисправность нагревательного элемента (ТЭНа)",
          cause: "Перегорел верхний, нижний или кольцевой ТЭН, либо обрыв проводки.",
          selfCheck: "Попробуйте включить отдельный режим (только верх или только гриль), чтобы понять, какой нагрев молчит.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F12",
          title: "Нет связи между платой индикации и силовым модулем",
          cause: "Окисление разъема шлейфа или сбой платы после скачка напряжения.",
          selfCheck: "Сделайте перезагрузку через автомат на 15 минут.",
          brandLabel: "Indesit / Ariston"
        },
        {
          code: "F15",
          title: "Залипание реле нагрева",
          cause: "Реле на силовой плате не размыкается, из-за чего духовка может перегреваться.",
          selfCheck: "Немедленно отключите духовку через автомат на щитке и вызовите мастера.",
          brandLabel: "Indesit / Ariston"
        }
      ],
      symptoms: [
        {
          code: "Выбивает автомат",
          title: "Выбивает автомат или УЗО при включении",
          cause: "Пробой ТЭНа или конфорки на корпус, оплавление клеммной колодки или короткое замыкание.",
          selfCheck: "Не включайте автомат повторно с усилием. Обесточьте линию до приезда мастера.",
          brandLabel: "По симптому"
        },
        {
          code: "Молчит конфорка",
          title: "Не греет одна конфорка или часть зон",
          cause: "Перегорела спираль Hi-Light, вышел из строя переключатель мощности или обрыв в цепи питания.",
          selfCheck: "Если перестала работать пара конфорок сразу, возможна проблема на вводе фазы или в клеммнике.",
          brandLabel: "По симптому"
        },
        {
          code: "Духовка холодная",
          title: "Свет горит, но духовка не греет",
          cause: "Перегорел ТЭН, неисправен термостат, термопредохранитель или не выставлен таймер.",
          selfCheck: "Убедитесь, что таймер духовки не стоит в режиме отложенного старта или ручной паузы.",
          brandLabel: "По симптому"
        },
        {
          code: "Не включается",
          title: "Плита или панель совсем не подает признаков жизни",
          cause: "Обрыв питания на клеммной колодке, сгоревшая силовая розетка, автомат или блок питания платы.",
          selfCheck: "Проверьте положение автомата в электрощитке. При запахе гари не пытайтесь включить.",
          brandLabel: "По симптому"
        }
      ]
    }
  };

  const activeErrorCodes = DIAGNOSTICS_BY_APPLIANCE[applianceType] || DIAGNOSTICS_BY_APPLIANCE.washer;
  const defaultBrandKey = Object.keys(activeErrorCodes)[0];
  const ALL_ERROR_CODES = Object.keys(activeErrorCodes).flatMap((key) => activeErrorCodes[key]);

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
    const brand = diagBrandEl ? diagBrandEl.value : defaultBrandKey;
    const list = activeErrorCodes[brand] || [];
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
          userSelectedBrand && diagBrandEl && diagBrandEl.value !== "symptoms" ? getSelectedBrandLabel() : ""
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
    const isSymptom = current.brandLabel === "По симптому";
    applyBtn.textContent = isSymptom ? "Написать по этому симптому" : "Отправить код мастеру";
    applyBtn.addEventListener("click", () => {
      if (isSymptom) {
        prefillMessage(current.title.toLowerCase(), "");
      } else {
        prefillMessage(
          "ошибка " + current.code + " (" + current.title.toLowerCase() + ")",
          current.brandLabel
        );
      }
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

  // 6. Dynamic online/offline indicator based on Saint Petersburg (MSK, UTC+3) active hours 10:00-23:00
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
    mskHour = (Number.isNaN(mskHour) ? new Date().getHours() : mskHour) % 24;
    const isOnline = mskHour >= 10 && mskHour < 23;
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
